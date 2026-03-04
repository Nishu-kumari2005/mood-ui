import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import "./WebcamFeed.css";

const EMOTIONS = {
  happy: { label: "Happy", emoji: "😊" },
  sad: { label: "Sad", emoji: "😢" },
  angry: { label: "Angry", emoji: "😠" },
  surprised: { label: "Surprised", emoji: "😮" },
  fearful: { label: "Fearful", emoji: "😨" },
  disgusted: { label: "Disgusted", emoji: "🤢" },
  neutral: { label: "Neutral", emoji: "😐" },
  no_face: { label: "No Face Detected", emoji: "🚫" },
};

function WebcamFeed() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);
  const emotionBufferRef = useRef([]);
  const stableEmotionRef = useRef(null);

  const [mood, setMood] = useState("neutral");

  const [emotionStats, setEmotionStats] = useState({
    happy: 0,
    sad: 0,
    angry: 0,
    neutral: 0,
    surprised: 0,
    disgusted: 0,
    fearful: 0,
  });

  useEffect(() => {
    const init = async () => {
      await startCamera();
      await loadModels();
    };

    init();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const startCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
    });

    videoRef.current.srcObject = stream;

    return new Promise((resolve) => {
      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play();
        resolve(); // wait until video ready
      };
    });
  };

  const loadModels = async () => {
    const MODEL_URL = "/models";

    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

    startDetection();
  };

  const startDetection = () => {
    intervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState !== 4) {
        return;
      }

      const detections = await faceapi
        .detectAllFaces(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.25,
          }),
        )
        .withFaceLandmarks()
        .withFaceExpressions();

      if (detections.length > 0) {
        const expressions = detections[0].expressions;

        const sorted = Object.entries(expressions).sort((a, b) => b[1] - a[1]);

        const dominantEmotion = sorted[0][0];
        const confidence = sorted[0][1]; // keep as number

        // Only push if confidence > 0.4
        if (confidence > 0.4) {
          emotionBufferRef.current.push(dominantEmotion);
        }

        if (emotionBufferRef.current.length > 10) {
          emotionBufferRef.current.shift();
        }

        const counts = {};
        emotionBufferRef.current.forEach((emo) => {
          counts[emo] = (counts[emo] || 0) + 1;
        });

        const emotions = Object.keys(counts);

        const stableEmotion =
          emotions.length > 0
            ? emotions.reduce((a, b) => (counts[a] > counts[b] ? a : b))
            : null;

        if (stableEmotion && stableEmotionRef.current !== stableEmotion) {
          stableEmotionRef.current = stableEmotion;

          // setMood(
          //   stableEmotion.charAt(0).toUpperCase() + stableEmotion.slice(1),
          // );

          setMood(stableEmotion.toLowerCase());

          setEmotionStats((prev) => ({
            ...prev,
            [stableEmotion]: (prev[stableEmotion] || 0) + 1,
          }));

          if (stableEmotion === "angry") {
            console.log("User seems frustrated");
          }

          if (stableEmotion === "sad") {
            console.log("User might need support");
          }
        }
      } else {
        setMood("no_face");
      }

      const canvas = canvasRef.current;
      const displaySize = {
        width: videoRef.current.videoWidth,
        height: videoRef.current.videoHeight,
      };

      faceapi.matchDimensions(canvas, displaySize);

      const resized = faceapi.resizeResults(detections, displaySize);

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      faceapi.draw.drawDetections(canvas, resized);
      faceapi.draw.drawFaceLandmarks(canvas, resized);
    }, 300);
  };

  const getThemeStyle = () => {
    switch (mood.toLowerCase()) {
      case "happy":
        return {
          background: "linear-gradient(135deg, #f6d365, #fda085)",
        };
      case "sad":
        return {
          background: "linear-gradient(135deg, #667eea, #764ba2)",
        };
      case "angry":
        return {
          background: "linear-gradient(135deg, #ff416c, #ff4b2b)",
        };
      case "neutral":
        return {
          background: "linear-gradient(135deg, #99e5ac, #72b681)",
        };
      case "surprised":
        return {
          background: "linear-gradient(135deg, #92ceec, #2f76bc)",
        };
      case "disgusted":
        return {
          background: "linear-gradient(135deg, #cfd9df, #e2ebf0)",
        };
      case "fearful":
        return {
          background: "linear-gradient(135deg, #667eea, #764ba2)",
        };
      default:
        return {
          background: "#111",
        };
    }
  };

  const musicSuggestions = {
    happy: ["Happy - Pharrell", "On Top of the World", "Good Life"],
    sad: ["Fix You - Coldplay", "Let Her Go", "Someone Like You"],
    angry: ["Believer - Imagine Dragons", "Stronger - Kanye West"],
    neutral: ["LoFi Chill Beats", "Focus Instrumentals"],
  };

  return (
    <div
      style={{
        ...getThemeStyle(),
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        transition: "all 0.6s ease",
        fontFamily: "Poppins, sans-serif",
      }}
    >
      <div
        style={{
          backdropFilter: "blur(20px)",
          background: "rgba(255,255,255,0.08)",
          padding: "30px",
          borderRadius: "20px",
          width: "900px",
          boxShadow: "0 20px 50px rgba(0,0,0,0.4)",
          color: "white",
        }}
      >
        <h1 style={{ textAlign: "center", marginBottom: 20 }}>
          AI Mood Detection Dashboard
        </h1>

        <div style={{ display: "flex", gap: "30px" }}>
          {/* Camera Section */}
          <div style={{ position: "relative" }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              width="400"
              height="300"
              style={{ borderRadius: "15px" }}
            />

            <canvas
              ref={canvasRef}
              width="400"
              height="300"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                borderRadius: "15px",
              }}
            />
          </div>

          {/* Right Side Panel */}
          <div style={{ flex: 1 }}>
            <h2 style={{ marginBottom: 10, fontSize: "24px"  }}>
              Current Mood: {EMOTIONS[mood]?.label} {EMOTIONS[mood]?.emoji}
            </h2>

            {/* Music Suggestions */}
            {musicSuggestions[mood.toLowerCase()] && (
              <div style={{ marginTop: 20 }}>
                <h3>🎵 Music Suggestions</h3>
                <ul>
                  {musicSuggestions[mood.toLowerCase()].map((song, i) => (
                    <li key={i}>{song}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Stats Dashboard */}
            <div style={{ marginTop: 25 }}>
              <h3>📊 Emotion Stats</h3>
              {Object.entries(emotionStats).map(([emotion, count]) => {
                const total = Object.values(emotionStats).reduce(
                  (a, b) => a + b,
                  0,
                );
                // const percent = ((count / total) * 100).toFixed(0);
                const percent =
                  total > 0 ? ((count / total) * 100).toFixed(0) : 0;

                return (
                  <div key={emotion} style={{ marginTop: 10 }}>
                    <div>
                      {emotion} ({percent}%)
                    </div>
                    <div
                      style={{
                        height: 8,
                        background: "rgba(255,255,255,0.2)",
                        borderRadius: 10,
                      }}
                    >
                      <div
                        style={{
                          width: `${percent}%`,
                          height: "100%",
                          background: "white",
                          borderRadius: 10,
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WebcamFeed;
