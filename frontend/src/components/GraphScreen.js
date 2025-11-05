import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { SigmaContainer, ControlsContainer, ZoomControl, FullScreenControl, useSigma } from "@react-sigma/core";
import { useLayoutForceAtlas2 } from "@react-sigma/layout-forceatlas2";
import Graph from "graphology";

/**
 * This is the new, "smarter" layout controller.
 * It will run the layout and, when the layout is finished, it will tell the camera to reset.
 * This is the most reliable way to frame the graph.
 */
const SmartLayoutAndCamera = () => {
  const sigma = useSigma();

  // The 'onConverged' callback is the key. It fires exactly when the layout has stabilized.
  useLayoutForceAtlas2({
    settings: { gravity: 1 },
    timeout: 2000,
    onConverged: () => {
      console.log("Layout converged, resetting camera.");
      sigma.camera.animatedReset({ duration: 500 });
    },
  });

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
                setGraphData(data);
                setLoading(false);
            })
            .catch(error => {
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
                g.addNode(node.key, {
                    label: `Account ${node.key}`,
                    x: Math.random() * 100,
                    y: Math.random() * 100,
                    size: 8,
                    color: "#008cc2"
                });
            }
        });
        graphData.edges.forEach(edge => {
            if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
                g.addEdge(edge.source, edge.target, { size: 2, type: 'arrow' });
            }
        });
        return g;
    }, [graphData]);

    if (!location.state) return (<div><h2>No filters selected.</h2><Link to="/">Go back</Link></div>);
    if (loading) return <div>Loading graph data...</div>;
    if (error) return <div><p style={{color: 'red'}}>{error}</p><Link to="/">Go Back</Link></div>;
    if (!graph || graph.order === 0) return <div><p>No data found for the selected filters.</p><Link to="/">Go Back</Link></div>;

    const containerStyle = {
      width: "100vw",
      height: "100vh",
    };

    return (
        <div style={containerStyle}>
            {/* The Link is now inside the SigmaContainer to ensure it always renders on top */}
            <SigmaContainer style={{ height: "100%", width: "100%" }} graph={graph} settings={{ allowInvalidContainer: true, renderEdgeLabels: true }}>
                
                {/* Use our new, smart component. It handles both layout and camera. */}
                <SmartLayoutAndCamera />
                
                <ControlsContainer position={"bottom-right"}>
                    <ZoomControl />
                    <FullScreenControl />
                </ControlsContainer>

                {/* We render the link last so it appears on top of the graph */}
                <div style={{ position: 'absolute', top: 10, left: 10 }}>
                    <Link to="/" style={{ background: 'white', padding: '5px', border: '1px solid black', textDecoration: 'none' }}>
                        Back to Filters
                    </Link>
                </div>
            </SigmaContainer>
        </div>
    );
};

export default GraphScreen;