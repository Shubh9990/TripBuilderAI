"""
Works out how the traveller gets there.

Flights (the default) use AviationStack MCP data. When the trip form asks for
train, car or bus, the airport lookup is skipped and the LLM writes guidance
for that mode instead; "best" compares all modes. The result is still stored
in `flight_results` so the rest of the graph is unchanged.
"""

import re

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from src.agents.prompts import (
    FLIGHT_AGENT_PROMPT,
    FLIGHT_SYSTEM_PROMPT,
    GROUND_MODE_ITEMS,
    GROUND_SYSTEM_PROMPT,
    GROUND_TRANSPORT_PROMPT,
    TRANSPORT_COMPARE_PROMPT,
)
from src.clients.llm import get_llm
from src.config.settings import (
    AIRLINE_DATA_CHAR_LIMIT,
    AIRPORT_DATA_CHAR_LIMIT,
)
from src.graph.state import TravelState
from src.mcp_servers.local import aviation_mcp_call
from src.utils.async_utils import bump_llm_calls, run_async, truncate


# The React trip form writes e.g. "Transport mode: train." into the request.
_MODE_RE = re.compile(r"transport mode:\s*(flight|train|car|bus|best)\b", re.IGNORECASE)


def transport_mode(query: str) -> str:
    match = _MODE_RE.search(query or "")
    return match.group(1).lower() if match else "flight"


def _ground_transport(query: str, mode: str) -> str:
    """Train / bus / road guidance - no airport data needed."""

    label = {"car": "road (car)"}.get(mode, mode)
    prompt = GROUND_TRANSPORT_PROMPT.format(
        query=query,
        mode=label,
        mode_items=GROUND_MODE_ITEMS[mode],
    )
    response = get_llm().invoke([
        SystemMessage(content=GROUND_SYSTEM_PROMPT),
        HumanMessage(content=prompt),
    ])
    return response.content


def flight_agent(state: TravelState):
    query = state["user_query"]
    mode = transport_mode(query)

    print(f"\nINSIDE TRANSPORT AGENT (mode={mode})\n")

    if mode in GROUND_MODE_ITEMS:
        try:
            transport_data = _ground_transport(query, mode)
        except Exception as e:
            transport_data = f"{mode.title()} information unavailable: {str(e)}"

        return {
            "flight_results": transport_data,
            "messages": [AIMessage(content=f"{mode.title()} recommendations generated")],
            "llm_calls": bump_llm_calls(state),
        }

    try:
        airports = run_async(aviation_mcp_call("list_airports"))
        airlines = run_async(aviation_mcp_call("list_airlines"))

        print("\nAIRPORTS:", airports)
        print("\nAIRLINES:", airlines)

        template = TRANSPORT_COMPARE_PROMPT if mode == "best" else FLIGHT_AGENT_PROMPT

        prompt = template.format(
            query=query,
            airport_data=truncate(airports, AIRPORT_DATA_CHAR_LIMIT),
            airline_data=truncate(airlines, AIRLINE_DATA_CHAR_LIMIT),
        )

        response = get_llm().invoke([
            SystemMessage(content=FLIGHT_SYSTEM_PROMPT),
            HumanMessage(content=prompt),
        ])

        flight_data = response.content

    except Exception as e:
        flight_data = f"Flight information unavailable: {str(e)}"

    return {
        "flight_results": flight_data,
        "messages": [
            AIMessage(content="Flight recommendations generated")
        ],
        "llm_calls": bump_llm_calls(state),
    }
