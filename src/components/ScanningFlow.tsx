"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { Camera, CheckCircle2 } from "lucide-react";

type GuideState = "red" | "amber" | "green";

export default function ScanningFlow() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camReady, setCamReady] = useState(false);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [feedbackText, setFeedbackText] = useState("Align your mouth in the guide");
  const [guideState, setGuideState] = useState<GuideState>("red");
  const [isSubmittingComplete, setIsSubmittingComplete] = useState(false);

  const VIEWS = [
    { label: "Front View", instruction: "Smile and look straight at the camera." },
    { label: "Left View", instruction: "Turn your head to the left." },
    { label: "Right View", instruction: "Turn your head to the right." },
    { label: "Upper Teeth", instruction: "Tilt your head back and open wide." },
    { label: "Lower Teeth", instruction: "Tilt your head down and open wide." },
  ];

  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCamReady(true);
        }
      } catch (err) {
        console.error("Camera access denied", err);
        setFeedbackText("Camera access is required to continue");
      }
    }

    startCamera();

    return () => {
      const video = videoRef.current;
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (currentStep >= 5) return;

    const feedbackByStep: { text: string; state: GuideState }[] = [
      { text: "Center your face inside the guide", state: "red" },
      { text: "Move slightly closer", state: "amber" },
      { text: "Hold steady", state: "amber" },
      { text: "Good position", state: "green" },
      { text: "Perfect, capture the final view", state: "green" },
    ];

    const current = feedbackByStep[currentStep];
    setFeedbackText(current.text);
    setGuideState(current.state);
  }, [currentStep]);

  useEffect(() => {
    if (currentStep !== 5 || isSubmittingComplete) return;

    async function notifyScanComplete() {
      try {
        setIsSubmittingComplete(true);

        await fetch("/api/notify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            scanId: `scan-${Date.now()}`,
            status: "completed",
          }),
        });
      } catch (error) {
        console.error("Failed to notify scan completion", error);
      }
    }

    notifyScanComplete();
  }, [currentStep, isSubmittingComplete]);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !camReady || currentStep >= 5) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    setCapturedImages((prev) => [...prev, dataUrl]);
    setCurrentStep((prev) => prev + 1);
  }, [camReady, currentStep]);

  const borderClass =
    guideState === "red"
      ? "border-red-500"
      : guideState === "amber"
      ? "border-amber-400"
      : "border-green-500";

  const glowClass =
    guideState === "red"
      ? "shadow-[0_0_30px_rgba(239,68,68,0.25)]"
      : guideState === "amber"
      ? "shadow-[0_0_30px_rgba(251,191,36,0.25)]"
      : "shadow-[0_0_30px_rgba(34,197,94,0.25)]";

  return (
    <div className="flex min-h-screen flex-col items-center bg-black text-white">
      <div className="flex w-full justify-between border-b border-zinc-800 bg-zinc-900 p-4">
        <h1 className="font-bold text-blue-400">DentalScan AI</h1>
        <span className="text-xs text-zinc-500">
          Step {Math.min(currentStep + 1, 5)}/5
        </span>
      </div>

      <div className="relative flex aspect-[3/4] w-full max-w-md items-center justify-center overflow-hidden bg-zinc-950">
        {currentStep < 5 ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover opacity-90"
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30" />

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                <div
                  className={`h-64 w-64 rounded-full border-4 transition-all duration-300 ${borderClass} ${glowClass}`}
                />
                <div className="absolute h-40 w-52 rounded-[999px] border border-white/20" />
                <span className="absolute px-6 text-center text-xs font-medium text-zinc-200">
                  {feedbackText}
                </span>
              </div>
            </div>

            <div className="absolute left-0 right-0 top-4 flex justify-center">
              <div
                className={`rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm ${
                  guideState === "red"
                    ? "bg-red-500/15 text-red-300"
                    : guideState === "amber"
                    ? "bg-amber-400/15 text-amber-200"
                    : "bg-green-500/15 text-green-300"
                }`}
              >
                {guideState === "red"
                  ? "Adjust position"
                  : guideState === "amber"
                  ? "Almost ready"
                  : "Stable capture"}
              </div>
            </div>

            <div className="absolute bottom-10 left-0 right-0 bg-gradient-to-t from-black via-black/60 to-transparent p-6 text-center">
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-zinc-400">
                {VIEWS[currentStep].label}
              </p>
              <p className="text-sm font-medium">{VIEWS[currentStep].instruction}</p>
            </div>
          </>
        ) : (
          <div className="p-10 text-center">
            <CheckCircle2 size={48} className="mx-auto mb-4 text-green-500" />
            <h2 className="text-xl font-bold">Scan Complete</h2>
            <p className="mt-2 text-zinc-400">Uploading results...</p>
          </div>
        )}
      </div>

      <div className="flex w-full justify-center p-10">
        {currentStep < 5 && (
          <button
            onClick={handleCapture}
            disabled={!camReady}
            className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white transition-transform active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white">
              <Camera className="text-black" />
            </div>
          </button>
        )}
      </div>

      <div className="flex w-full gap-2 overflow-x-auto p-4">
        {VIEWS.map((view, index) => (
          <div
            key={view.label}
            className={`h-20 w-16 shrink-0 rounded border-2 ${
              index === currentStep
                ? "border-blue-500 bg-blue-500/10"
                : "border-zinc-800"
            }`}
          >
            {capturedImages[index] ? (
              <img
                src={capturedImages[index]}
                alt={view.label}
                className="h-full w-full rounded object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-700">
                {index + 1}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}