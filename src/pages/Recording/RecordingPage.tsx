import React from "react";
import { AppSettings, RecordingItem, Script } from "../../types";
import { RecordingStudio } from "../../components/RecordingStudio/RecordingStudio";

interface RecordingPageProps {
  scripts: Script[];
  activeScript: Script | null;
  onSelectScript: (script: Script) => void;
  recordings: RecordingItem[];
  onRecordingSaved: (item: RecordingItem) => void;
  onDeleteRecording: (id: string) => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
}

export const RecordingPage: React.FC<RecordingPageProps> = (props) => {
  return <RecordingStudio {...props} />;
};
