
import React, { useRef, useEffect, useImperativeHandle, forwardRef, useState } from 'react';

export interface CameraFeedHandles {
  captureFrame: () => string | null;
}

interface CameraFeedProps {
    isCameraActive: boolean;
}

const CameraFeed = forwardRef<CameraFeedHandles, CameraFeedProps>(({ isCameraActive }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Effect for acquiring and releasing the camera stream (runs once on mount/unmount)
  useEffect(() => {
    const enableCamera = async () => {
      try {
        let stream: MediaStream;
        // First, try to get the environment-facing camera
        try {
            stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: "environment" } 
            });
        } catch (err) {
            console.warn("Failed to get environment camera, trying default camera:", err);
            // Fallback to any available camera
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }
        
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setError(null);
      } catch (err) {
        console.error("Error accessing any camera:", err);
        setError("Could not access the camera. Please check permissions and try again.");
      }
    };
    
    enableCamera();

    // Cleanup function: release camera when component unmounts
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []); // Empty dependency array means this runs only on mount and unmount

  // Effect for controlling the active state of the camera (play/pause tracks)
  useEffect(() => {
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
            track.enabled = isCameraActive;
        });
    }
    if (videoRef.current) {
        if (isCameraActive) {
            videoRef.current.play().catch(e => console.error("Video play failed:", e));
        } else {
            videoRef.current.pause();
        }
    }
  }, [isCameraActive]);

  useImperativeHandle(ref, () => ({
    captureFrame: () => {
      if (videoRef.current && canvasRef.current && isCameraActive) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        if (context) {
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          // Returns a base64 encoded string of the image
          return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
        }
      }
      return null;
    },
  }), [isCameraActive]);

  if (error) {
    return <div className="p-4 bg-red-800 text-white rounded-lg text-center">{error}</div>;
  }

  return (
    <div className="relative w-full max-w-2xl mx-auto border-4 border-gray-600 rounded-lg overflow-hidden shadow-2xl">
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-auto block" />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
});

export default CameraFeed;
