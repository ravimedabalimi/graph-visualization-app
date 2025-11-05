from fastapi import FastAPI, HTTPException
from neo4j import GraphDatabase, exceptions
from pydantic import BaseModel, Field
from datetime import datetime, date
import os
from typing import Optional

app = FastAPI(title="Graph Network API")

# --- Neo4j Connection ---
# Read connection details from environment variables
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "test123456789")
driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))

class FilterModel(BaseModel):
    start_date: date
    end_date: date
    min_amount: float = Field(default=0.0, ge=0)
    no_hops: int = Field(default=0, ge=0)


# +++ Get Date from database +++
class DateRangeResponse(BaseModel):
    min_date: Optional[str] = None
    max_date: Optional[str] = None

@app.get("/api/transactions/daterange", response_model=DateRangeResponse)
def get_date_range():
    """
    Queries the database for the earliest and latest transaction timestamps.
    """
    query = """
    MATCH ()-[r:TRANSACTION]->()
    return
    toString(min(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T')))) AS minDate,
    toString(max(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T')))) AS maxDate
    """
    try:
        # Commented because taking lot of time
        """
        
        with driver.session() as session:
            result = session.run(query).single()
            if result and result["minDate"] and result["maxDate"]:
                min_date_str = result["minDate"]
                max_date_str = result["maxDate"]
                
                # Format for the HTML datetime-local input: YYYY-MM-DDTHH:MM
                return {
                    "min_date": min_date_str[:16],
                    "max_date": max_date_str[:16]
                }
            print(result)
            # Return null if no transactions are found
            return {"min_date": None, "max_date": None}
        """
        min_date = "2022-09-01"
        max_date = "2022-09-18"

        return {"min_date": min_date, "max_date": max_date}
    except exceptions.ServiceUnavailable:
        raise HTTPException(status_code=503, detail="Could not connect to the database.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
# +++ END: NEW CODE +++    

@app.on_event("startup")
async def startup_event():
    # Test the database connection on startup
    try:
        driver.verify_connectivity()
        print("Successfully connected to Neo4j.")
    except exceptions.ServiceUnavailable:
        print("Could not connect to Neo4j. Please check the connection details and ensure the database is running.")

@app.on_event("shutdown")
def shutdown_event():
    driver.close()

@app.post("/api/graph")
def get_graph_data(filters: FilterModel):
    # Limiting results for browser performance is a good practice
    query = """
        MATCH (from:ACCOUNT)-[r:TRANSACTION]->(to:ACCOUNT)
        WHERE 
        date(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T'))) >= $start_date AND
        date(datetime(replace(replace(r.timestamp, '/', '-'), ' ', 'T'))) <= $end_date AND
        r.amount_paid >= $min_amount
        RETURN id(from) AS source, id(to) AS target
        LIMIT 10000
        """

    try:
        with driver.session() as session:
            result = session.run(query, {
                "start_date": filters.start_date,
                "end_date": filters.end_date,
                "min_amount": filters.min_amount,
                "no_hops": filters.no_hops
            })

            nodes = set()
            edges = []
            for i, record in enumerate(result):
                source = str(record["source"])
                target = str(record["target"])
                nodes.add(source)
                nodes.add(target)
                edges.append({"source": source, "target": target, "key": i}) # Each edge needs a unique key

             # +++ ADD THIS LOGGING BLOCK +++
            print("--- BACKEND LOG ---")
            print(f"Query found {len(list(nodes))} nodes and {len(edges)} edges.")
            print("-------------------")

            return {"nodes": [{"key": node} for node in list(nodes)], "edges": edges}
    except exceptions.ServiceUnavailable:
        raise HTTPException(status_code=503, detail="Could not connect to the database.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"message": "Backend for Graph Visualization is running"}
