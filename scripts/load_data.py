import pandas as pd
from neo4j import GraphDatabase, exceptions
import os
import time

class Neo4jDataLoader:
    def __init__(self, uri, user, password):
        self.driver = GraphDatabase.driver(uri, auth=(user, password))

    def close(self):
        self.driver.close()

    def verify_connection(self):
        print("Attempting to connect to Neo4j...")
        try:
            self.driver.verify_connectivity()
            print("Connection successful.")
            return True
        except exceptions.ServiceUnavailable:
            print("Connection failed. Is the Neo4j container running and accessible?")
            return False
        except exceptions.AuthError:
            print("Authentication failed. Please check your username and password.")
            return False

    def load_accounts(self, filename):
        # Using MERGE to prevent creating duplicate accounts if the script is run multiple times
        query = '''
        LOAD CSV WITH HEADERS FROM 'file:///' + $filename AS row
        FIELDTERMINATOR ','
        MERGE (a:Account {id: row.Account})
        '''
        with self.driver.session(database="neo4j") as session:
            session.run(query, filename=filename)
        print(f"Loaded or merged accounts from {filename}")

    def load_transactions(self, filename):
        query = '''
        LOAD CSV WITH HEADERS FROM 'file:///' + $filename AS row
        FIELDTERMINATOR ','
        MATCH (from:Account {id: row.`From Bank Account`})
        MATCH (to:Account {id: row.`To Bank Account`})
        CREATE (from)-[:SENT_PAYMENT {
            amount: toFloat(row.Amount),
            timestamp: datetime(row.Timestamp)
        }]->(to)
        '''
        with self.driver.session(database="neo4j") as session:
            session.run(query, filename=filename)
        print(f"Loaded transactions from {filename}")

if __name__ == "__main__":
    NEO4J_URI = "bolt://localhost:7687"
    NEO4J_USER = "neo4j"
    NEO4J_PASSWORD = "test123456789"

    ACCOUNTS_FILE = "HI-Medium_accounts.csv"
    TRANSACTIONS_FILE = "HI-Medium_Trans.csv"

    print("--- Neo4j Data Loader ---")
    print(f"IMPORTANT: Make sure your CSV files are placed in: '/Users/ravi_medabalimi/Documents/neo4j/import'")
    print("This script connects to your existing Neo4j instance to load the data.")

    data_loader = Neo4jDataLoader(NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)

    if data_loader.verify_connection():
        print("\nCreating constraints for faster import (optional but recommended)...")
        with data_loader.driver.session() as session:
            try:
                session.run("CREATE CONSTRAINT ON (a:Account) ASSERT a.id IS UNIQUE")
            except exceptions.ClientError:
                print("Account ID constraint already exists.")

        print("\nLoading data...")
        data_loader.load_accounts(ACCOUNTS_FILE)
        data_loader.load_transactions(TRANSACTIONS_FILE)

        print("\n--- Data loading complete! ---")
    else:
        print("\n--- Data loading failed. Please resolve connection issues. ---")

    data_loader.close()
