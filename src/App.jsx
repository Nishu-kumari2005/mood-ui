import { useState } from "react";
import { themes } from "./styles/themes";
import WebcamFeed from "./components/WebcamFeed";


function App() {
  const [mood, setMood] = useState("neutral");

  const theme = themes[mood];

  return (
    <div
      style={{
        background: theme.background,
        color: theme.color,
        height: "100vh",
        padding: "20px",
        transition: "0.4s"
      }}
    >
      <h1>Emotion UI Simulator</h1>

      {/* <h2>Current Mood: {mood}</h2> */}

      <WebcamFeed />

      {/* <MoodControls setMood={setMood} /> */}
    </div>
  );
}

export default App;
