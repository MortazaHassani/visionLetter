
import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { analyzeLetter } from './services/geminiService';
import CameraFeed from './components/CameraFeed';
import ActionButton from './components/ActionButton';
import Spinner from './components/Spinner';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import type { AnalysisResult, CalendarEvent } from './types';
import { AppState } from './types';
import type { CameraFeedHandles } from './components/CameraFeed';

// Icons
const CameraIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.776 48.776 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" /></svg>;
const ReadAloudIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" /></svg>;
const CalendarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0h18M-4.5 12h18" /></svg>;
const ResetIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 11.667 0l3.182-3.182m0-11.667a8.25 8.25 0 0 0-11.667 0L2.985 7.982" /></svg>;

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cameraRef = useRef<CameraFeedHandles>(null);
  const { speak, cancel, isSpeaking } = useTextToSpeech();

  const handleScanLetter = useCallback(async () => {
    cancel();
    const imageBase64 = cameraRef.current?.captureFrame();
    if (!imageBase64) {
      const errorMsg = "Could not capture frame from camera.";
      setError(errorMsg);
      setAppState(AppState.ERROR);
      speak(errorMsg);
      return;
    }

    setAppState(AppState.ANALYZING);
    setError(null);
    setAnalysisResult(null);

    try {
      const result = await analyzeLetter(imageBase64);
      setAnalysisResult(result);
      setAppState(AppState.RESULT_SHOWN);
      speak(result.summary, () => {
        speak(`Would you like me to read the full letter${result.calendarEvent ? ", or create a calendar event?" : "?"}`);
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(errorMsg);
      setAppState(AppState.ERROR);
      speak(errorMsg);
    }
  }, [cancel, speak]);

  const handleReadFullText = useCallback(() => {
    if (analysisResult) {
      speak(analysisResult.fullText);
    }
  }, [analysisResult, speak]);

  const createGoogleCalendarLink = (event: CalendarEvent) => {
    const formatDateTime = (date: string, time: string | null) => {
      const d = new Date(`${date}T${time || '00:00:00'}`);
      return d.toISOString().replace(/-|:|\.\d\d\d/g, "");
    };

    const startDate = formatDateTime(event.date, event.time);
    // Assuming a 1-hour duration for the event
    const endDateObj = new Date(`${event.date}T${event.time || '00:00:00'}`);
    endDateObj.setHours(endDateObj.getHours() + 1);
    const endDate = endDateObj.toISOString().replace(/-|:|\.\d\d\d/g, "");

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${startDate}/${endDate}`,
      location: event.location || '',
      details: `Event created from letter analysis. \n\nFull text:\n${analysisResult?.fullText || ''}`
    });
    return `https://www.google.com/calendar/render?${params.toString()}`;
  };

  const handleCreateEvent = useCallback(() => {
    if (analysisResult?.calendarEvent) {
      speak("Creating a calendar event for you to review.");
      const link = createGoogleCalendarLink(analysisResult.calendarEvent);
      window.open(link, '_blank');
    }
  }, [analysisResult]);

  const resetApp = useCallback(() => {
    cancel();
    setAppState(AppState.IDLE);
    setAnalysisResult(null);
    setError(null);
  }, [cancel]);

  const isCameraVisible = appState === AppState.IDLE;

  return (
    <main className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-4xl flex flex-col items-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-2 text-center">AI Letter Assistant</h1>
            <p className="text-lg text-gray-400 mb-6 text-center">Point your camera at a letter and press Scan.</p>
            
            <div className={`w-full overflow-hidden transition-[max-height] duration-500 ease-in-out ${isCameraVisible ? 'max-h-[1000px]' : 'max-h-0'}`}>
                <CameraFeed ref={cameraRef} isCameraActive={isCameraVisible} />
            </div>

            <div className="flex flex-col items-center w-full px-4">
                {appState === AppState.IDLE && (
                    <div className="mt-4">
                      <ActionButton 
                        onClick={handleScanLetter}
                        ariaLabel="Scan letter using camera"
                        icon={<CameraIcon />}
                      >
                        Scan Letter
                      </ActionButton>
                    </div>
                )}

                {appState === AppState.ANALYZING && (
                    <div className="text-center">
                        <Spinner />
                        <p className="mt-4 text-lg">Analyzing your letter...</p>
                    </div>
                )}

                {appState === AppState.RESULT_SHOWN && (
                    <>
                        <div className="w-full max-w-2xl p-4 bg-gray-800 rounded-lg mb-4" aria-live="polite">
                            <h2 className="text-xl font-bold text-blue-300">Summary</h2>
                            <p className="mt-1 text-lg">{analysisResult?.summary}</p>
                        </div>
                        <ActionButton 
                            onClick={handleReadFullText} 
                            ariaLabel="Read full letter aloud"
                            icon={<ReadAloudIcon/>}
                            disabled={isSpeaking}
                        >
                          Read Full Letter
                        </ActionButton>
                        {analysisResult?.calendarEvent && (
                          <ActionButton 
                            onClick={handleCreateEvent} 
                            ariaLabel="Create calendar event"
                            icon={<CalendarIcon />}
                            disabled={isSpeaking}
                          >
                            Create Calendar Event
                          </ActionButton>
                        )}
                        <ActionButton 
                            onClick={resetApp} 
                            ariaLabel="Scan a new letter"
                            icon={<ResetIcon />}
                        >
                          Scan New Letter
                        </ActionButton>
                    </>
                )}

                {appState === AppState.ERROR && (
                    <>
                         <div className="w-full max-w-2xl p-4 bg-red-800 rounded-lg mb-4" aria-live="assertive">
                            <h2 className="text-xl font-bold">Error</h2>
                            <p className="mt-1 text-lg">{error}</p>
                        </div>
                        <ActionButton 
                            onClick={resetApp} 
                            ariaLabel="Try again"
                            icon={<ResetIcon />}
                        >
                          Try Again
                        </ActionButton>
                    </>
                )}
            </div>
        </div>
    </main>
  );
}
