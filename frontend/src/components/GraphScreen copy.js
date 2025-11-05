import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { SigmaContainer, ControlsContainer, ZoomControl, FullScreenControl, useSigma } from "@react-sigma/core";
import { useLayoutForceAtlas2 } from "@react-sigma/layout-forceatlas2";
import Graph from "graphology";

// // IMPORTANT: Corrected CSS import path
// import "@react-sigma/core/styles.css";

// This is the new component that uses the hook to run the layout algorithm
const GraphLayoutController = () => {
  const { start, stop } = useLayoutForceAtlas2({ settings: { gravity: 1 } });
  const sigma = useSigma();

  useEffect(() => {
    // Start the layout when the component mounts
    start();
    // Stop the layout when the component unmounts
    return () => stop();
  }, [start, stop]); // Rerun effect only if start/stop functions change

  return null; // This component doesn't render anything itself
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
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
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
        graphData.nodes.forEach(node => g.addNode(node.key, { label: node.key, x: Math.random(), y: Math.random(), size: 5 }));
        graphData.edges.forEach(edge => {
            // Ensure nodes exist before adding edge to prevent errors
            if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
                g.addEdge(edge.source, edge.target, { size: 2 });
            }
        });

        // +++ LOG 2: Is the graph object being built correctly? +++
        console.log("--- FRONTEND LOG 2: Graph Object Created ---");
        console.log(`Graphology object has ${g.order} nodes and ${g.size} edges.`);
        console.log(g);
        console.log("-----------------------------------------");        // +++ LOG 2: Is the graph object being built correctly? +++
        console.log("--- FRONTEND LOG 2: Graph Object Created ---");
        console.log(`Graphology object has ${g.order} nodes and ${g.size} edges.`);
        console.log(g);
        console.log("-----------------------------------------");

        return g;
    }, [graphData]);

    if (!location.state) {
        return (
            <div>
                <h2>No filters selected.</h2>
                <Link to="/">Go back to the filter screen</Link>
            </div>
        );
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
                {/* Use the new layout controller component */}
                <GraphLayoutController />
                <ControlsContainer position={"bottom-right"}>
                    <ZoomControl />
                    <FullScreenControl />
                </ControlsContainer>
            </SigmaContainer>
        </div>
    );
};

export default GraphScreen;