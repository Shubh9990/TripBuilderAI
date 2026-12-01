"""Every prompt template used by the travel agents."""

FLIGHT_SYSTEM_PROMPT = "You are an expert travel flight planner."

FLIGHT_AGENT_PROMPT = """
You are a travel flight expert.

User Query:
{query}

Airport Information:
{airport_data}

Airline Information:
{airline_data}

Generate:

1. Likely departure airport
2. Likely arrival airport
3. Airlines serving this route
4. Typical flight duration
5. Estimated airfare range
6. Peak season pricing warning
7. Booking advice

Return concise travel guidance.
"""


GROUND_SYSTEM_PROMPT = (
    "You are an expert in surface travel - trains, buses and road trips - "
    "with deep knowledge of Indian Railways, intercity buses and highways."
)

GROUND_TRANSPORT_PROMPT = """
The traveller has chosen to travel by {mode}. Do NOT suggest flights.

User Query:
{query}

Generate concise, practical guidance for getting there by {mode}:

{mode_items}

Be honest about uncertainty: say fares and timings are approximate and
should be confirmed when booking.
"""

GROUND_MODE_ITEMS = {
    "train": """1. Departure and arrival stations (main station plus any better alternative)
2. 2-4 suitable trains (name/number if known), departure times and journey duration
3. Approximate fare per person for the requested class
4. Overnight vs day options and which is better here
5. Booking advice (e.g. IRCTC, when bookings open, Tatkal, waitlist tips)
6. Getting from the arrival station to the hotel area""",
    "bus": """1. Boarding and drop points
2. Typical operators and bus types on this route
3. Journey duration and best departure times (overnight options)
4. Approximate fare per person for the requested bus type
5. Booking advice (e.g. redBus / state transport sites, cancellation)
6. Comfort and safety tips for the journey""",
    "car": """1. Recommended route and highways, total distance and realistic drive time
2. Suggested break points or an overnight stop if the drive is long
3. Estimated cost: fuel and tolls for self-drive, or a typical cab fare with driver
4. Road conditions, season-specific warnings and permits if needed
5. Parking at the destination and local driving tips
6. Scenic stops or food stops worth making on the way""",
}

TRANSPORT_COMPARE_PROMPT = """
The traveller wants you to compare ways of getting there and recommend the best.

User Query:
{query}

Airport Information:
{airport_data}

Airline Information:
{airline_data}

Compare flight, train, bus and road (car/cab) for this route in a short
markdown table: door-to-door time, approximate cost per person, comfort,
and who each option suits. Leave out options that don't exist for the route.
Then give a clear recommendation for this group and budget, with booking tips.
Fares are approximate - say so.
"""


ITINERARY_SYSTEM_PROMPT = "You are an expert travel planner."

ITINERARY_AGENT_PROMPT = """
Create a complete travel itinerary.

User Query:
{user_query}

Transport Results (flights, train, bus or road - whichever the traveller chose):
{flight_results}

Hotel Results:
{hotel_results}

Weather Results:
{weather_results}

Make the itinerary practical, budget-aware, and easy to follow.
"""


FINAL_SYSTEM_PROMPT = "You are a professional AI travel booking assistant."

FINAL_AGENT_PROMPT = """
Generate the final travel response for the user.

User Request:
{user_query}

Getting There (transport guidance):
{flight_results}

Hotels:
{hotel_results}

Weather:
{weather_results}

Itinerary:
{itinerary}

Format the final answer beautifully using these sections:

1. Trip Summary
2. Getting There (use the traveller's chosen mode - flight, train, bus or road trip; title the section accordingly, e.g. "Train Options")
3. Hotel Suggestions
4. Weather Information
5. Day-by-Day Itinerary
6. Estimated Budget
7. Final Recommendations


Important:
- Be clear and practical.
- If the trip is by flight, mention that the live flight API may not provide ticket prices.
- Never switch the traveller to a different transport mode than the one they asked for, unless they asked you to compare options.
- Include weather-based travel advice.
- Keep the response useful for real travel planning.
"""


HOTEL_SEARCH_QUERY = "Best hotels for {user_query}"


WEATHER_RESULTS_TEMPLATE = """
        Current Weather:
        {weather_data}

        Forecast:
        {forecast_data}
        """


DESTINATION_EXTRACTION_PROMPT = """
    Extract only the destination city or country.

    Query:
    {query}

    Return only destination name.
    """
