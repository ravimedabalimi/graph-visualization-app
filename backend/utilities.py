from neo4j import GraphDatabase, exceptions
import os
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "test123456789")
driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))


query = """
MATCH ()-[r:TRANSACTION]->()
return
toString(min(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T')))) AS minDate,
toString(max(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T')))) AS maxDate
"""

with driver.session() as session:
    result = session.run(query).single()
    if result and result["minDate"] and result["maxDate"]:
        min_date_str = result["minDate"]
        max_date_str = result["maxDate"]
        

    print(f"min_date : {min_date_str[:16]}, max_date : {max_date_str[:16]}")