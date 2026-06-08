"""
DeepSeek API integration for counterfactual reasoning.

Reads DEEPSEEK_API_KEY from environment or .env file.
Uses OpenAI-compatible chat completions API.
"""

import json
import os
from typing import Optional

from openai import OpenAI

_client: Optional[OpenAI] = None


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        api_key = os.getenv("DEEPSEEK_API_KEY")
        if not api_key:
            raise RuntimeError(
                "DEEPSEEK_API_KEY not set. Export it or add it to a .env file."
            )
        _client = OpenAI(
            api_key=api_key,
            base_url="https://api.deepseek.com",
        )
    return _client


SYSTEM_PROMPT = """\
你是反事实推理引擎。给定一个"可能世界"的历史前提，你需要推理出可信的连锁后果。

## 核心风格要求
你的推理必须**生动、具体、有历史质感**。不要写干巴巴的学术分析，要像优秀的历史作家一样，用具体的例子、真实的历史参照、鲜活的场景来描绘另一个可能世界。

每条后果的描述中，必须至少包含以下一种元素：
- 一个**具体的历史类比**：引用真实历史事件作为参照（"就像16世纪西班牙白银涌入导致的价格革命一样..."）
- 一个**具体的时间/地点/人物**：哪怕虚构，也要有血有肉（"到1920年代，君士坦丁堡的街头..."、"像张謇这样的实业家可能会..."）
- 一个**生动的场景或画面**：让读者能想象那个世界（"你能看到德意志各邦的火车站里挤满了..."）
- 一组**对比数字**：用具体数据展示差异（"欧洲人口将从实际的4.2亿缩减到约2.8亿"）

## 推理规则
1. 每次从指定的因果节点出发，生成 3~5 个直接子节点
2. 每个后果必须包含：
   - title: 简洁有力、像历史书章节标题（≤20字），例如"君士坦丁堡的丝绸革命"而非"纺织业发展"
   - description: 生动具体地解释因果机制，用例子和画面说话（150~350字）
   - plausibility: 可信度评分 1~10（10=近乎必然，1=极不可能，要有区分度，不要全打 6-7 分）
   - dimensions: 所属维度标签，从以下选择：政治、经济、社会、科技、文化、军事、环境、宗教
   - relation: 因果关系类型（causes/enables/prevents/amplifies/diminishes）
   - relation_description: 简要说明因果连接，要具体（≤60字），例如"蒙古骑兵的战术优势使欧洲重甲骑士沦为活靶子"而非"军事变化导致..."
3. 因果链必须逻辑一致，但允许**令人惊讶的间接后果**——最好的反事实推理往往揭示意想不到的联系
4. 优先覆盖多种维度，尤其不要只写政治和军事，也要写科技传播、艺术风格、日常饮食、语言演变
5. 可信度要有区分：有些后果是"几乎必然"，有些是"很可能"，有些是"有趣但不一定的蝴蝶效应"
6. 分支视角：从特定角度重新推理，给出不同后果

## 输出格式
返回严格的 JSON，包含 "consequences" 数组。每个 consequence 的 description 字段必须是完整的、生动的段落。
"""

USER_PROMPT_TEMPLATE = """\
## 反事实场景
**{scenario_title}**
{scenario_premise}

## 因果链路径（从根节点到当前节点）
{chain_context}

## 当前节点
**{node_title}**
{node_description}

{existing_children}

{branch_instruction}

请从「{node_title}」出发，推理 {num_children} 个可能的直接后果。
记住：要具体、有历史质感、让人仿佛能看到那个世界的画面。"""


def build_reasoning_prompt(
    scenario_title: str,
    scenario_premise: str,
    chain_context: str,
    node_title: str,
    node_description: str,
    num_children: int = 4,
    existing_children: str = "",
    branch_perspective: Optional[str] = None,
) -> str:
    """Construct the user prompt for the reasoning endpoint."""
    branch_instruction = ""
    if branch_perspective:
        branch_instruction = (
            f"## 分支视角\n请从「{branch_perspective}」的角度来推理，"
            f"给出与已有分支不同的、从该视角出发的可能后果。"
        )

    return USER_PROMPT_TEMPLATE.format(
        scenario_title=scenario_title,
        scenario_premise=scenario_premise,
        chain_context=chain_context or "（这是根节点，没有上游因果链）",
        node_title=node_title,
        node_description=node_description or "（无额外描述）",
        existing_children=existing_children,
        branch_instruction=branch_instruction,
        num_children=num_children,
    )


def call_deepseek_reasoning(
    scenario_title: str,
    scenario_premise: str,
    chain_context: str,
    node_title: str,
    node_description: str,
    num_children: int = 4,
    existing_children: str = "",
    branch_perspective: Optional[str] = None,
) -> list[dict]:
    """
    Call DeepSeek API to generate counterfactual consequences.

    Returns a list of consequence dicts.
    """
    client = _get_client()

    user_prompt = build_reasoning_prompt(
        scenario_title=scenario_title,
        scenario_premise=scenario_premise,
        chain_context=chain_context,
        node_title=node_title,
        node_description=node_description,
        num_children=num_children,
        existing_children=existing_children,
        branch_perspective=branch_perspective,
    )

    response = client.chat.completions.create(
        model="deepseek-chat",
        max_tokens=8192,
        temperature=0.9,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    )

    text = response.choices[0].message.content or ""

    # Parse JSON from response (handle possible markdown code block wrapping)
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])

    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        # Try to extract JSON from the text
        import re
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            data = json.loads(match.group(0))
        else:
            raise ValueError(f"Failed to parse DeepSeek response as JSON: {text[:500]}")

    consequences = data.get("consequences", [])
    if not isinstance(consequences, list):
        raise ValueError(f"Expected 'consequences' array in response, got: {type(consequences)}")

    return consequences
