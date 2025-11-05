import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import FilterScreen from './components/FilterScreen';
import GraphScreen from './components/GraphScreen';
import './App.css';

function App() {
  return (
    <div className="App">
      <Router>
        <Routes>
          <Route path="/" element={<FilterScreen />} />
          <Route path="/graph" element={<GraphScreen />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;
