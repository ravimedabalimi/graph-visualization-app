import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { SigmaContainer, ControlsContainer, ZoomControl, FullScreenControl } from "@react-sigma/core";
// We are definitely using the HOOK, as confirmed by the error message.
import { useLayoutForceAtlas2 } from "@react-sigma/layout-forceatlas2";
import Graph from "graphology";

/**
 * This is the correct component to run the layout algorithm.
 * It calls the hook, and the hook itself takes care of starting and stopping the layout.
 */
const ForceAtlas2Layout = () => {
  // We just need to call the hook. It will handle the layout automatically.
  // We can pass settings and a timeout to automatically stop it after a duration.
  useLayoutForceAtlas2({ settings: { gravity: 1 }, timeout: 2000 });
  return null;
};

const GraphScreen = () => {
    const location = useLocation();
    const [graphData, setGraphData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { startDate, endDate, minAmount } = location.state || {};

    useEffect(() => {
        if (startDate && endDate) {
            setLoading(true);
            setError('');
            fetch('/api/graph', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start_date: startDate,
                    end_date: endDate,
                    min_amount: parseFloat(minAmount)
                }),
            })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                return response.json();
            })
            .then(data => {


                // +++ LOG 1: What data did we receive? +++
                console.log("--- FRONTEND LOG 1: Data Received from API ---");
                console.log(data);
                console.log(`Received ${data.nodes.length} nodes and ${data.edges.length} edges.`);
                console.log("-------------------------------------------");

                setGraphData(data);
                setLoading(false);
            })
            .catch(error => {
                console.error('Error fetching graph data:', error);
                setError('Failed to fetch graph data. Is the backend running?');
                setLoading(false);
            });
        }
    }, [startDate, endDate, minAmount]);

    const graph = useMemo(() => {
        if (!graphData) return null;
        const g = new Graph({ multi: true });
        graphData.nodes.forEach(node => {
            if (!g.hasNode(node.key)) {
                g.addNode(node.key, { label: node.key, x: Math.random(), y: Math.random(), size: 5 });
            }
        });
        graphData.edges.forEach(edge => {
            if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
                g.addEdge(edge.source, edge.target, { size: 2, type: 'arrow' });
            }
        });

    
        // +++ LOG 2: Is the graph object being built correctly? +++
        console.log("--- FRONTEND LOG 2: Graph Object Created ---");
        console.log(`Graphology object has ${g.order} nodes and ${g.size} edges.`);
        console.log(g);
        console.log("-----------------------------------------");

        return g;
    }, [graphData]);

    if (!location.state) {
        return (<div><h2>No filters selected.</h2><Link to="/">Go back</Link></div>);
    }
    if (loading) return <div>Loading graph data...</div>;
    if (error) return <div><p style={{color: 'red'}}>{error}</p><Link to="/">Go Back</Link></div>;
    if (!graph || graph.order === 0) return <div><p>No data found for the selected filters.</p><Link to="/">Go Back</Link></div>;

    return (
        <div style={{ height: "100vh", width: "100vw", position: 'relative' }}>
             <Link to="/" style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000, background: 'white', padding: '5px', border: '1px solid black', textDecoration: 'none' }}>
                Back to Filters
            </Link>
            <SigmaContainer graph={graph} style={{ height: "100%", width: "100%" }} settings={{ allowInvalidContainer: true, renderEdgeLabels: true }}>
                
                {/* We render our new, correct layout component here */}
                <ForceAtlas2Layout />

                <ControlsContainer position={"bottom-right"}>
                    <ZoomControl />
                    <FullScreenControl />
                </ControlsContainer>
            </SigmaContainer>
        </div>
    );
};

export default GraphScreen;