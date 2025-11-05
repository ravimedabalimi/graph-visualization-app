import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function FilterScreen() {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [minAmount, setMinAmount] = useState(100);
    const [numHops, setNumHops] = useState(2);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');    
    const navigate = useNavigate();

     // This useEffect hook runs once when the component mounts
    useEffect(() => {
        fetch('/api/transactions/daterange')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                if (data.min_date && data.max_date) {
                    setStartDate(data.min_date);
                    setEndDate(data.max_date);
                } else {
                    setError('Could not retrieve date range from the database. Please ensure data is loaded.');
                }
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch date range:", err);
                setError('Failed to contact backend for date range. Is the backend running?');
                setLoading(false);
            });
    }, []); // The empty array [] ensures this effect runs only once

    const handleSubmit = (event) => {
        event.preventDefault();
        navigate('/graph', { state: { startDate, endDate, minAmount, numHops } });
    };


    if (loading) {
        return <div>Loading available date range from database...</div>;
    }
    
    if (error) {
        return <div style={{padding: '20px', color: 'red'}}>
            <h2>Error</h2>
            <p>{error}</p>
        </div>
    }
    
    /*
    return (
        <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
            <h1>Payment Network Visualization</h1>
            <p>Select filters to visualize the transaction network.</p>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', maxWidth: '400px', gap: '15px' }}>
                <div>
                    <label>Start Date:</label>
                    <input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required style={{width: '100%', padding: '8px'}} />
                </div>
                <div>
                    <label>End Date:</label>
                    <input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required style={{width: '100%', padding: '8px'}}/>
                </div>
                <div>
                    <label>Minimum Transaction Amount:</label>
                    <input type="number" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} style={{width: '100%', padding: '8px'}}/>
                </div>
                <button type="submit" style={{padding: '10px', cursor: 'pointer'}}>Visualize Network</button>
            </form>
        </div>
    );
    */

    

    return (
    <div
        style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'sans-serif',
        backgroundColor: '#f9fafc'
        }}
    >
        <div
        style={{
            textAlign: 'center',
            background: '#fff',
            padding: '40px',
            borderRadius: '12px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
            width: '100%',
            maxWidth: '400px'
        }}
        >
        <h1 style={{ marginBottom: '10px' }}>Payment Network Visualization</h1>
        <p style={{ marginBottom: '20px' }}>Select filters to visualize the transaction network.</p>
        <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}
        >
            <div>
            <label>Start Date:</label>
            <input
                type="date-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                style={{ width: '100%', padding: '8px' }}
            />
            </div>
            <div>
            <label>End Date:</label>
            <input
                type="date-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                style={{ width: '100%', padding: '8px' }}
            />
            </div>
            <div>
            <label>Minimum Transaction Amount:</label>
            <input
                type="number"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                style={{ width: '100%', padding: '8px' }}
            />
            </div>
            <div>
            <label>Number of Hops:</label>
            <input
                type="number"
                min="1"
                value={numHops}
                onChange={(e) => setNumHops(e.target.value)}
                placeholder="e.g. 2"
                style={{ width: '100%', padding: '8px' }}
            />
            </div>
            <button
            type="submit"
            style={{
                padding: '10px',
                backgroundColor: '#007bff',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold'
            }}
            >
            Visualize Network
            </button>
        </form>
        </div>
    </div>
    );

}

export default FilterScreen;
