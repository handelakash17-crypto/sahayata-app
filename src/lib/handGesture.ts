import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

export type GestureKey = "OPEN_PALM" | "THUMBS_UP" | "POINT_ONE" | "VICTORY" | "FIST";

export const GESTURE_LABELS: Record<
  GestureKey,
  {
    emoji: string;
    name: string;
    phrases: { en: string; bn: string; hi: string };
  }
> = {
  OPEN_PALM: {
    emoji: "🖐️",
    name: "Open Palm",
    phrases: {
      en: "Please help me, I need assistance",
      bn: "দয়া করে আমাকে সাহায্য করুন",
      hi: "कृपया मेरी मदद करें",
    },
  },
  THUMBS_UP: {
    emoji: "👍",
    name: "Thumbs Up",
    phrases: {
      en: "Yes, that is good",
      bn: "হ্যাঁ, এটা ঠিক আছে",
      hi: "हाँ, यह ठीक है",
    },
  },
  POINT_ONE: {
    emoji: "☝️",
    name: "Index Point",
    phrases: {
      en: "I need water please",
      bn: "আমার জল লাগবে",
      hi: "मुझे पानी चाहिए",
    },
  },
  VICTORY: {
    emoji: "✌️",
    name: "Two Fingers",
    phrases: {
      en: "Thank you very much",
      bn: "অনেক ধন্যবাদ",
      hi: "बहुत-बहुत धन्यवाद",
    },
  },
  FIST: {
    emoji: "✊",
    name: "Closed Fist",
    phrases: {
      en: "Please stop or wait a moment",
      bn: "দয়া করে থামুন বা একটু দাঁড়ান",
      hi: "कृपया रुकें या थोड़ा इंतज़ार करें",
    },
  },
};

function isFingerExtended(
  landmarks: NormalizedLandmark[],
  tipIdx: number,
  pipIdx: number
): boolean {
  return landmarks[tipIdx].y < landmarks[pipIdx].y - 0.02;
}

export function classifyHandGesture(
  landmarks: NormalizedLandmark[]
): GestureKey | null {
  if (!landmarks || landmarks.length < 21) return null;

  const indexUp = isFingerExtended(landmarks, 8, 6);
  const middleUp = isFingerExtended(landmarks, 12, 10);
  const ringUp = isFingerExtended(landmarks, 16, 14);
  const pinkyUp = isFingerExtended(landmarks, 20, 18);

  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const indexMcp = landmarks[5];

  const thumbUp =
    thumbTip.y < thumbIp.y - 0.02 && thumbTip.y < indexMcp.y;

  if (indexUp && middleUp && ringUp && pinkyUp && thumbUp) {
    return "OPEN_PALM";
  }

  if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
    return "FIST";
  }

  if (indexUp && !middleUp && !ringUp && !pinkyUp) {
    return "POINT_ONE";
  }

  if (indexUp && middleUp && !ringUp && !pinkyUp) {
    return "VICTORY";
  }

  if (thumbUp && !indexUp && !middleUp && !ringUp && !pinkyUp) {
    return "THUMBS_UP";
  }

  return null;
}
