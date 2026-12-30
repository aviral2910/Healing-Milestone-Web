"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Car,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  HeartPulse,
  Lightbulb,
  Loader2,
  LogIn,
  MessageCircle,
  Mic,
  MicOff,
  Moon,
  PhoneCall,
  PhoneOff,
  ShieldAlert,
  ShieldCheck,
  Siren,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import {
  IceContactEditor,
  isIceConfigValid,
} from "@/components/tag/IceContactEditor";
import { SafeCallerContactCard } from "@/components/tag/SafeCallerContactCard";
import { DigitalPackInvoice } from "@/components/tag/DigitalPackInvoice";
import {
  arePhoneNumbersSame,
  collectIceSuggestions,
} from "@/lib/vehicleIceHelper";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const VEHICLE_NUMBER_RE =
  /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;
const normalizeVehicleNumber = (v: string) =>
  v.replace(/[\s-]+/g, "").toUpperCase();

type TagStatus = "unclaimed" | "active" | "disabled";

interface PublicTagData {
  tagCode: string;
  status: TagStatus;
  vehicleLabel?: string | null;
  dndActive?: boolean;
  privacyProtected?: boolean;
  contactPhone?: string | null;
  maskedCallAvailable?: boolean;
  ice?: {
    hasContact?: boolean;
    maskedCallAvailable?: boolean;
    contactPhone?: string | null;
  } | null;
}

const ALERT_REASONS = [
  {
    id: "blocking",
    label: "Your car is blocking mine",
    icon: Car,
  },
  {
    id: "lights_on",
    label: "Headlights or window left open",
    icon: Lightbulb,
  },
  {
    id: "towing",
    label: "Towing / security alert",
    icon: Siren,
  },
  {
    id: "emergency",
    label: "Accident / Urgent emergency",
    icon: ShieldAlert,
  },
];

export default function PublicVehicleTagPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tagCode = (params?.id ?? "").toUpperCase();
  const { user, loginWithGoogle } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tagData, setTagData] = useState<PublicTagData | null>(null);

  // Alert state
  const [selectedReason, setSelectedReason] = useState("blocking");
  const [note, setNote] = useState("");
  const [sendingChannel, setSendingChannel] = useState<
    "notification" | "whatsapp" | "call" | null
  >(null);
  const [alertSent, setAlertSent] = useState<
    "notification" | "whatsapp" | "call" | null
  >(null);
  const [callEndNotice, setCallEndNotice] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const [callStatus, setCallStatus] = useState<
    "idle" | "connecting" | "ringing" | "connected"
  >("idle");
  const [callTarget, setCallTarget] = useState<"driver" | "ice">("driver");
  const [callSecondsLeft, setCallSecondsLeft] = useState(59);
  const [isMuted, setIsMuted] = useState(false);
  const iceSectionRef = useRef<HTMLDivElement | null>(null);
  const twilioDeviceRef = useRef<{ destroy: () => void } | null>(null);
  const plivoClientRef = useRef<{
    hangup?: () => void;
    logout?: () => void;
    mute?: () => void;
    unmute?: () => void;
  } | null>(null);
  const plivoCleanupRef = useRef<(() => void) | null>(null);
  const callSessionIdRef = useRef(0);
  const callLoginTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeCallRef = useRef<{
    disconnect: () => void;
    mute?: (shouldMute?: boolean) => void;
  } | null>(null);
  const callRingingRef = useRef(false);
  const callConnectedRef = useRef(false);
  const callManualHangupRef = useRef(false);
  const callFallbackSentRef = useRef(false);

  // Claim state
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [maskedCallerNumber, setMaskedCallerNumber] = useState<string | null>(
    null
  );
  const [callerVcardUrl, setCallerVcardUrl] = useState<string | null>(null);
  const [firstTimePrivacyActivated, setFirstTimePrivacyActivated] =
    useState(false);
  const [showIce, setShowIce] = useState(true);
  const [iceContactName, setIceContactName] = useState("");
  const [iceContactPhone, setIceContactPhone] = useState("");
  const [allMineTags, setAllMineTags] = useState<
    Array<{
      tagCode?: string | null;
      vehicleNumber?: string | null;
      vehicleLabel?: string | null;
      whatsappNumber?: string | null;
      iceContactName?: string | null;
      iceContactPhone?: string | null;
    }>
  >([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [myTagsCount, setMyTagsCount] = useState<number | null>(null);
  const [myActiveTags, setMyActiveTags] = useState<
    {
      tagCode: string;
      vehicleNumber?: string | null;
      vehicleLabel?: string | null;
      isActive?: boolean;
      dndActive?: boolean;
      dndUntil?: string | null;
      iceContactName?: string | null;
      iceContactPhone?: string | null;
    }[]
  >([]);
  const [claimMode, setClaimMode] = useState<"link" | "new">("new");
  const [claimStep, setClaimStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedLinkVehicle, setSelectedLinkVehicle] = useState<string>("");
  const [discardTagCode, setDiscardTagCode] = useState<string>("");
  const [singleQrLinkMode, setSingleQrLinkMode] = useState<"keep" | "replace">(
    "keep"
  );
  const [justActivated, setJustActivated] = useState<{
    tagCode: string;
    vehicleNumber: string;
    vehicleLabel: string;
    replacedTagCode?: string;
  } | null>(null);
  const [hasPrivacyShield, setHasPrivacyShield] = useState(false);
  const [togglingPrivacy, setTogglingPrivacy] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [privacyModalError, setPrivacyModalError] = useState<string | null>(
    null
  );
  const [purchasingPackKind, setPurchasingPackKind] = useState<string | null>(
    null
  );
  const [reviewingPackKind, setReviewingPackKind] = useState<string | null>(
    null
  );
  const [dndModalOpen, setDndModalOpen] = useState(false);
  const [dndMinutes, setDndMinutes] = useState<number>(30);
  const [savingDnd, setSavingDnd] = useState(false);
  const [slotUsage, setSlotUsage] = useState<{
    used: number;
    max: number;
  } | null>(null);

  const DND_OPTIONS = [
    { minutes: 10, label: "10 min" },
    { minutes: 20, label: "20 min" },
    { minutes: 30, label: "30 min" },
    { minutes: 40, label: "40 min" },
    { minutes: 50, label: "50 min" },
    { minutes: 60, label: "1 hr" },
    { minutes: 120, label: "2 hrs" },
    { minutes: 180, label: "3 hrs" },
    { minutes: 360, label: "6 hrs" },
  ] as const;

  const ownerTagRecord = user
    ? myActiveTags.find((t) => t.tagCode === tagCode)
    : undefined;
  const isOwner = Boolean(ownerTagRecord);

  const formatOwnerDndUntil = (iso?: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  };

  const handleSetOwnerDnd = async (durationMinutes: number) => {
    if (!user || !tagData || savingDnd) return;
    setSavingDnd(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/vehicle-dnd`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleNumber: ownerTagRecord?.vehicleNumber || undefined,
          tagCode,
          durationMinutes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || "Could not update DND Mode.");
        return;
      }
      const nextActive = Boolean(data.dndActive);
      const nextUntil = (data.dndUntil as string | null) ?? null;
      setMyActiveTags((prev) =>
        prev.map((t) =>
          t.tagCode === tagCode ||
          (ownerTagRecord?.vehicleNumber &&
            t.vehicleNumber === ownerTagRecord.vehicleNumber)
            ? { ...t, dndActive: nextActive, dndUntil: nextUntil }
            : t
        )
      );
      // Re-fetch public tag so contactPhone/maskedCallAvailable stay in sync
      const pubRes = await fetch(`${API_BASE}/${tagCode}`);
      if (pubRes.ok) {
        const pubData = await pubRes.json();
        setTagData(pubData);
      } else {
        setTagData((prev) => (prev ? { ...prev, dndActive: nextActive } : prev));
      }
      setDndModalOpen(false);
    } catch {
      setError("Network error updating DND Mode.");
    } finally {
      setSavingDnd(false);
    }
  };

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        return resolve(true);
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleToggleOwnerPrivacy = async () => {
    if (!user || !tagData || togglingPrivacy) return;
    if (!hasPrivacyShield && !tagData.privacyProtected) {
      setPrivacyModalError(null);
      setPrivacyModalOpen(true);
      return;
    }
    const nextShowPhone = Boolean(tagData.privacyProtected);
    setTogglingPrivacy(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/${tagCode}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ showPhone: nextShowPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        setPrivacyModalError(null);
        setPrivacyModalOpen(true);
        return;
      }
      if (!res.ok) {
        setError(data.detail || "Could not update privacy mode.");
        return;
      }
      const nextPrivacy = !nextShowPhone;
      setTagData((prev) =>
        prev
          ? {
              ...prev,
              privacyProtected: nextPrivacy,
              contactPhone: nextPrivacy
                ? null
                : data?.tag?.whatsappNumber || prev.contactPhone || null,
            }
          : prev
      );
    } catch {
      setError("Network error updating privacy mode.");
    } finally {
      setTogglingPrivacy(false);
    }
  };

  const handleBuyPrivacyPack = async (orderKind: string) => {
    if (!user || purchasingPackKind) return;
    setPurchasingPackKind(orderKind);
    setPrivacyModalError(null);
    try {
      const token = await user.getIdToken();
      const createRes = await fetch(`${API_BASE}/orders/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderKind,
          sourceTagCode: tagCode || undefined,
        }),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        throw new Error(createData.detail || "Could not initiate payment.");
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error("Could not load Razorpay checkout SDK.");
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            open: () => void;
            on?: (
              event: string,
              cb: (resp: { error?: { description?: string } }) => void
            ) => void;
          };
        }
      ).Razorpay;

      let paymentSucceeded = false;
      const wasPrivacyActive = hasPrivacyShield;
      const rzp = new RazorpayCtor({
        key: createData.razorpayKeyId,
        amount: createData.amountPaise,
        currency: createData.currency || "INR",
        name: "Healing Milestones",
        description: createData.label || "Privacy Shield",
        order_id: createData.razorpayOrderId,
        prefill: {
          name: user.displayName || undefined,
          email: user.email || undefined,
        },
        theme: { color: "#D4AF37" },
        modal: {
          ondismiss: () => {
            if (!paymentSucceeded) {
              setPurchasingPackKind(null);
            }
          },
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          paymentSucceeded = true;
          try {
            const freshToken = await user.getIdToken();
            const verifyRes = await fetch(`${API_BASE}/orders/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${freshToken}`,
              },
              body: JSON.stringify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              setPrivacyModalError(
                `${verifyData.detail || "Payment verification failed."} Payment Ref: ${resp.razorpay_payment_id} — share this Ref on WhatsApp Support if debited.`
              );
              return;
            }
            setHasPrivacyShield(true);
            setPrivacyMode(true);
            const resolvedCallerNum =
              verifyData?.privacyPlan?.maskedCallerNumber ||
              maskedCallerNumber ||
              null;
            const resolvedVcardUrl =
              verifyData?.privacyPlan?.callerVcardUrl || callerVcardUrl || null;
            if (resolvedCallerNum) setMaskedCallerNumber(resolvedCallerNum);
            if (resolvedVcardUrl) setCallerVcardUrl(resolvedVcardUrl);
            if (!wasPrivacyActive && resolvedCallerNum) {
              setFirstTimePrivacyActivated(true);
            }
            // Automatically enable Privacy Mode on this tag if already claimed (or just activated)
            if (tagData?.status === "active" || Boolean(justActivated)) {
              const patchRes = await fetch(`${API_BASE}/${tagCode}`, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${freshToken}`,
                },
                body: JSON.stringify({ showPhone: false }),
              });
              if (patchRes.ok) {
                setTagData((prev) =>
                  prev
                    ? {
                        ...prev,
                        privacyProtected: true,
                        contactPhone: null,
                      }
                    : prev
                );
              }
            }
            setReviewingPackKind(null);
            setPrivacyModalOpen(false);
          } catch {
            setPrivacyModalError(
              `Network error while verifying payment (Ref: ${resp.razorpay_payment_id}). Your plan will auto-confirm shortly — refresh or share this Ref on WhatsApp Support.`
            );
          } finally {
            setPurchasingPackKind(null);
          }
        },
      });
      rzp.on?.("payment.failed", (resp) => {
        setPrivacyModalError(
          resp?.error?.description ||
            "Payment failed or was declined. Please try again."
        );
        setPurchasingPackKind(null);
      });
      rzp.open();
    } catch (e) {
      setPrivacyModalError(
        e instanceof Error ? e.message : "Payment failed. Please try again."
      );
      setPurchasingPackKind(null);
    }
  };

  useEffect(() => {
    if (!user) {
      setMyTagsCount(null);
      setMyActiveTags([]);
      setHasPrivacyShield(false);
      setPrivacyMode(false);
      setSlotUsage(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await user.getIdToken();
        const [mineRes, planRes] = await Promise.all([
          fetch(`${API_BASE}/mine`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE}/privacy-plan`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        let listLen = 0;
        if (mineRes.ok && active) {
          const data = await mineRes.json();
          const list = Array.isArray(data?.tags) ? data.tags : [];
          listLen = list.length;
          setMyTagsCount(list.length);
          const linked = list.filter(
            (t: { vehicleNumber?: string | null }) => Boolean(t.vehicleNumber)
          );
          setMyActiveTags(linked);
          setAllMineTags(list);
          if (linked.length > 0) {
            setClaimMode("link");
            const forVehParam =
              typeof window !== "undefined"
                ? normalizeVehicleNumber(
                    new URLSearchParams(window.location.search).get(
                      "forVehicle"
                    ) || ""
                  )
                : "";
            const matchedVeh = forVehParam
              ? linked.find(
                  (t: { vehicleNumber?: string | null }) =>
                    normalizeVehicleNumber(t.vehicleNumber || "") ===
                    forVehParam
                )
              : null;
            setSelectedLinkVehicle(
              (matchedVeh?.vehicleNumber || linked[0].vehicleNumber || "").toUpperCase()
            );
          }
        }
        if (planRes.ok && active) {
          const planData = await planRes.json();
          const isActive = Boolean(planData?.isActive);
          setHasPrivacyShield(isActive);
          setPrivacyMode(isActive);
          setMaskedCallerNumber(
            typeof planData?.maskedCallerNumber === "string"
              ? planData.maskedCallerNumber
              : null
          );
          setCallerVcardUrl(
            typeof planData?.callerVcardUrl === "string"
              ? planData.callerVcardUrl
              : null
          );
          setSlotUsage({
            used: Number(planData?.usedQrSlots ?? listLen),
            max: Number(planData?.maxQrSlots ?? 2),
          });
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const loadTag = async () => {
    if (!tagCode) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(tagCode)}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Safety tag not found.");
      }
      const data = (await res.json()) as PublicTagData;
      setTagData(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load tag.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTag();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagCode]);

  useEffect(() => {
    if (loading || !tagData || typeof window === "undefined") return;
    const targetParam = new URLSearchParams(window.location.search)
      .get("target")
      ?.trim()
      .toLowerCase();
    if (targetParam === "ice" && iceSectionRef.current) {
      iceSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [loading, tagData]);

  const cleanupPlivoClient = () => {
    try {
      plivoCleanupRef.current?.();
    } catch {}
    plivoCleanupRef.current = null;
    try {
      plivoClientRef.current?.hangup?.();
      plivoClientRef.current?.logout?.();
    } catch {}
    plivoClientRef.current = null;
  };

  useEffect(() => {
    return () => {
      callSessionIdRef.current += 1;
      if (callLoginTimerRef.current) {
        clearTimeout(callLoginTimerRef.current);
        callLoginTimerRef.current = null;
      }
      try {
        activeCallRef.current?.disconnect();
        twilioDeviceRef.current?.destroy();
      } catch {}
      cleanupPlivoClient();
    };
  }, []);

  useEffect(() => {
    if (callStatus !== "connected") {
      setCallSecondsLeft(59);
      return;
    }
    const timer = setInterval(() => {
      setCallSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [callStatus]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    try {
      if (plivoClientRef.current) {
        if (nextMuted) {
          plivoClientRef.current.mute?.();
        } else {
          plivoClientRef.current.unmute?.();
        }
      }
      if (activeCallRef.current?.mute) {
        activeCallRef.current.mute(nextMuted);
      }
      setIsMuted(nextMuted);
    } catch {}
  };

  const handleEndMaskedCall = (manual = true) => {
    if (manual) {
      callManualHangupRef.current = true;
    }
    callSessionIdRef.current += 1;
    if (callLoginTimerRef.current) {
      clearTimeout(callLoginTimerRef.current);
      callLoginTimerRef.current = null;
    }
    try {
      activeCallRef.current?.disconnect();
      twilioDeviceRef.current?.destroy();
    } catch {}
    cleanupPlivoClient();
    activeCallRef.current = null;
    twilioDeviceRef.current = null;
    setIsMuted(false);
    setCallStatus("idle");
    setCallTarget("driver");
  };

  const triggerFailedCallFallback = async (
    reasonMsg?: string,
    notice?: { title: string; subtitle: string }
  ) => {
    if (callFallbackSentRef.current) return;
    callFallbackSentRef.current = true;
    console.error("[MaskedCall] Fallback triggered:", reasonMsg || notice?.title);
    handleEndMaskedCall(false);
    if (notice) {
      setCallEndNotice(notice);
    }
    setError(
      reasonMsg ||
        "Voice carrier couldn't connect right now — sending an instant private alert to the owner instead."
    );
    await handleSendAlert("call");
  };

  const startTwilioCall = async (
    token: string,
    target: "driver" | "ice",
    sessionId: number
  ) => {
    const { Device } = await import("@twilio/voice-sdk");
    if (sessionId !== callSessionIdRef.current || callManualHangupRef.current) {
      return;
    }
    const device = new Device(token, {
      edge: ["singapore", "roaming"],
    });
    twilioDeviceRef.current = device;

    const call = await device.connect({
      params: { tagCode, callTarget: target },
    });
    activeCallRef.current = call;

    call.on("ringing", () => {
      if (sessionId === callSessionIdRef.current) {
        callRingingRef.current = true;
        setCallStatus("ringing");
      }
    });
    call.on("accept", () => {
      if (sessionId !== callSessionIdRef.current) return;
      callConnectedRef.current = true;
      setCallStatus("connected");
    });
    call.on("disconnect", () => {
      if (sessionId !== callSessionIdRef.current) return;
      if (!callConnectedRef.current && !callManualHangupRef.current) {
        void triggerFailedCallFallback(
          undefined,
          callRingingRef.current
            ? {
                title: "Call Declined or Unanswered",
                subtitle:
                  "The vehicle owner couldn't take your call right now — we've sent them an instant private alert instead.",
              }
            : undefined
        );
      } else {
        handleEndMaskedCall(false);
      }
    });
    call.on("cancel", () => {
      if (sessionId !== callSessionIdRef.current) return;
      if (!callConnectedRef.current && !callManualHangupRef.current) {
        void triggerFailedCallFallback(
          undefined,
          callRingingRef.current
            ? {
                title: "Call Declined or Unanswered",
                subtitle:
                  "The vehicle owner couldn't take your call right now — we've sent them an instant private alert instead.",
              }
            : undefined
        );
      } else {
        handleEndMaskedCall(false);
      }
    });
    call.on("error", (err: { message?: string }) => {
      if (sessionId !== callSessionIdRef.current) return;
      void triggerFailedCallFallback(
        err?.message || "Call failed — sending an instant private alert instead."
      );
    });
  };

  const handleStartMaskedCall = async (target: "driver" | "ice" = "driver") => {
    if (callStatus !== "idle") return;
    const sessionId = callSessionIdRef.current + 1;
    callSessionIdRef.current = sessionId;
    callRingingRef.current = false;
    callConnectedRef.current = false;
    callManualHangupRef.current = false;
    callFallbackSentRef.current = false;
    setCallEndNotice(null);
    setIsMuted(false);
    setCallTarget(target);
    setCallStatus("connecting");
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/call-token?target=${target}`,
        { method: "POST" }
      );
      if (res.status === 503 || res.status === 402) {
        setCallStatus("idle");
        setCallTarget("driver");
        if (target === "ice") {
          setError(
            "Masked emergency call credits are currently unavailable. Please send an urgent alert above."
          );
          return;
        }
        await handleSendAlert("call");
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not start masked call.");
      }
      const data = await res.json();
      if (data.provider === "plivo") {
        let plivoRetriedTwilio = false;
        const clearLoginTimer = () => {
          if (callLoginTimerRef.current) {
            clearTimeout(callLoginTimerRef.current);
            callLoginTimerRef.current = null;
          }
        };

        const handlePlivoPreConnectFailure = async (
          reason: string,
          cause?: unknown
        ) => {
          if (sessionId !== callSessionIdRef.current) return;
          clearLoginTimer();
          console.error("[MaskedCall][Plivo] pre-connect failure:", reason, cause);
          // Once the owner's phone has already rung, never re-ring via Twilio.
          if (callRingingRef.current) {
            await triggerFailedCallFallback(undefined, {
              title: "Call Declined or Unanswered",
              subtitle:
                "The vehicle owner couldn't take your call right now — we've sent them an instant private alert instead.",
            });
            return;
          }
          if (
            !plivoRetriedTwilio &&
            !callManualHangupRef.current &&
            !callConnectedRef.current
          ) {
            plivoRetriedTwilio = true;
            cleanupPlivoClient();
            setCallStatus("connecting");
            try {
              const fbRes = await fetch(
                `${API_BASE}/${encodeURIComponent(tagCode)}/call-token?target=${target}&provider=twilio&fallback=true`,
                { method: "POST" }
              );
              if (fbRes.ok) {
                const fbData = await fbRes.json();
                if (fbData?.token) {
                  await startTwilioCall(String(fbData.token), target, sessionId);
                  return;
                }
              }
            } catch (fbErr) {
              console.error("[MaskedCall][Twilio fallback] failed:", fbErr);
            }
          }
          await triggerFailedCallFallback(reason);
        };

        try {
          const plivoMod = await import("plivo-browser-sdk");
          const modAny = plivoMod as unknown as {
            default?: unknown;
            Plivo?: unknown;
          };
          const defaultAny = modAny.default as { default?: unknown } | undefined;
          const winAny = window as unknown as { Plivo?: unknown };
          const PlivoCtor = (
            typeof modAny.default === "function"
              ? modAny.default
              : typeof defaultAny?.default === "function"
                ? defaultAny.default
                : typeof modAny.Plivo === "function"
                  ? modAny.Plivo
                  : winAny.Plivo
          ) as (new (opts: Record<string, unknown>) => {
            client: {
              on: (event: string, fn: (...args: unknown[]) => void) => void;
              removeListener?: (
                event: string,
                fn: (...args: unknown[]) => void
              ) => void;
              call: (dest: string, headers: Record<string, string>) => boolean;
              hangup?: () => void;
              logout?: () => void;
              loginWithAccessToken: (token: string) => boolean;
            };
          }) | null;

          if (typeof PlivoCtor !== "function") {
            throw new Error("Plivo browser SDK failed to load.");
          }

          const plivoSdk = new PlivoCtor({
            debug: "WARN",
            permOnClick: true,
            enableTracking: false,
            closeProtection: false,
            clientRegion: "south_asia",
          });
          const client = plivoSdk.client as {
            on: (event: string, fn: (...args: unknown[]) => void) => void;
            removeListener?: (
              event: string,
              fn: (...args: unknown[]) => void
            ) => void;
            call: (dest: string, headers: Record<string, string>) => boolean;
            hangup?: () => void;
            logout?: () => void;
            mute?: () => void;
            unmute?: () => void;
            loginWithAccessToken: (token: string) => boolean;
          };
          plivoClientRef.current = client;

          let dialStarted = false;

          const onLogin = () => {
            if (sessionId !== callSessionIdRef.current) return;
            clearLoginTimer();
            if (dialStarted || callManualHangupRef.current) return;
            dialStarted = true;
            const headers: Record<string, string> = data.callGrant
              ? { "X-PH-Grant": String(data.callGrant) }
              : {};
            client.call(String(data.callDestination), headers);
          };

          const onLoginFailed = (cause?: unknown) => {
            if (sessionId !== callSessionIdRef.current) return;
            console.error("[MaskedCall][Plivo]", "onLoginFailed", cause);
            if (!callManualHangupRef.current) {
              void handlePlivoPreConnectFailure(
                "Voice login failed — sending an instant private alert instead.",
                cause
              );
            }
          };

          const onLoginFailedWithError = (cause?: unknown) => {
            if (sessionId !== callSessionIdRef.current) return;
            console.error(
              "[MaskedCall][Plivo]",
              "onLoginFailedWithError",
              cause
            );
            if (!callManualHangupRef.current) {
              void handlePlivoPreConnectFailure(
                "Voice login failed — sending an instant private alert instead.",
                cause
              );
            }
          };

          const onMediaPermission = (evt?: unknown) => {
            if (sessionId !== callSessionIdRef.current) return;
            const mediaEvt = evt as { status?: string } | undefined;
            if (mediaEvt && mediaEvt.status === "failure") {
              console.error("[MaskedCall][Plivo]", "onMediaPermission", evt);
              clearLoginTimer();
              void triggerFailedCallFallback(
                "Microphone access was blocked — sending an instant private alert instead."
              );
            }
          };

          const onCallRemoteRinging = () => {
            if (sessionId !== callSessionIdRef.current) return;
            callRingingRef.current = true;
            setCallStatus("ringing");
          };

          const onCallAnswered = () => {
            if (sessionId !== callSessionIdRef.current) return;
            callConnectedRef.current = true;
            setCallStatus("connected");
          };

          const onCallTerminated = (cause?: unknown) => {
            if (sessionId !== callSessionIdRef.current) return;
            clearLoginTimer();
            if (!callConnectedRef.current && !callManualHangupRef.current) {
              console.error("[MaskedCall][Plivo]", "onCallTerminated", cause);
              void handlePlivoPreConnectFailure(
                "Voice carrier couldn't connect right now — sending an instant private alert to the owner instead.",
                cause
              );
            } else {
              handleEndMaskedCall(false);
            }
          };

          const onCallFailed = (cause?: unknown) => {
            if (sessionId !== callSessionIdRef.current) return;
            clearLoginTimer();
            console.error("[MaskedCall][Plivo]", "onCallFailed", cause);
            if (!callManualHangupRef.current) {
              void handlePlivoPreConnectFailure(
                "Call could not connect — sending an instant private alert instead.",
                cause
              );
            } else {
              handleEndMaskedCall(false);
            }
          };

          const listeners: Array<[string, (...args: unknown[]) => void]> = [
            ["onLogin", onLogin],
            ["onLoginFailed", onLoginFailed],
            ["onLoginFailedWithError", onLoginFailedWithError],
            ["onMediaPermission", onMediaPermission],
            ["onCallRemoteRinging", onCallRemoteRinging],
            ["onCallAnswered", onCallAnswered],
            ["onCallTerminated", onCallTerminated],
            ["onCallFailed", onCallFailed],
          ];
          for (const [ev, fn] of listeners) {
            client.on(ev, fn);
          }
          plivoCleanupRef.current = () => {
            for (const [ev, fn] of listeners) {
              client.removeListener?.(ev, fn);
            }
          };

          callLoginTimerRef.current = setTimeout(() => {
            if (
              sessionId === callSessionIdRef.current &&
              !dialStarted &&
              !callManualHangupRef.current
            ) {
              void handlePlivoPreConnectFailure(
                "Voice connection timed out — sending an instant private alert instead.",
                "login_timeout"
              );
            }
          }, 12000);

          const loginInitiated = client.loginWithAccessToken(String(data.token));
          if (!loginInitiated) {
            console.error(
              "[MaskedCall][Plivo] loginWithAccessToken returned false"
            );
            await handlePlivoPreConnectFailure(
              "Voice login failed — sending an instant private alert instead.",
              "loginWithAccessToken_returned_false"
            );
          }
        } catch (plivoErr) {
          await handlePlivoPreConnectFailure(
            plivoErr instanceof Error
              ? `${plivoErr.message} Sending an instant private alert instead.`
              : "Could not start Plivo masked call — sending an instant private alert instead.",
            plivoErr
          );
        }
      } else {
        await startTwilioCall(String(data.token), target, sessionId);
      }
    } catch (e) {
      await triggerFailedCallFallback(
        e instanceof Error
          ? `${e.message} Sending an instant private alert instead.`
          : "Could not start masked call — sending an instant private alert instead."
      );
    }
  };

  const handleSendAlert = async (
    channel: "notification" | "whatsapp" | "call" = "notification"
  ) => {
    setSendingChannel(channel);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/alert`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: selectedReason,
            message: note.trim() || undefined,
            channel,
          }),
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not send alert right now.");
      }
      setAlertSent(channel);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send alert.");
    } finally {
      setSendingChannel(null);
    }
  };

  const groupedExistingVehicles = myActiveTags.reduce<
    {
      vehicleNumber: string;
      vehicleLabel?: string | null;
      tags: typeof myActiveTags;
    }[]
  >((acc, t) => {
    const vNum = (t.vehicleNumber || "").toUpperCase();
    if (!vNum) return acc;
    const found = acc.find((g) => g.vehicleNumber === vNum);
    if (found) {
      found.tags.push(t);
    } else {
      acc.push({
        vehicleNumber: vNum,
        vehicleLabel: t.vehicleLabel,
        tags: [t],
      });
    }
    return acc;
  }, []);

  const selectedVehicleGroup = groupedExistingVehicles.find(
    (g) => g.vehicleNumber === selectedLinkVehicle
  );

  const handleLinkExisting = async () => {
    if (!user || !selectedVehicleGroup || selectedVehicleGroup.tags.length === 0)
      return;
    if (selectedVehicleGroup.tags.length >= 2 && !discardTagCode) {
      setError(
        "This vehicle already has 2 QR tags. Please select 1 QR tag to discard."
      );
      return;
    }
    const replaceCode =
      selectedVehicleGroup.tags.length >= 2
        ? discardTagCode
        : singleQrLinkMode === "replace"
          ? selectedVehicleGroup.tags[0]?.tagCode
          : undefined;
    const survivingTag =
      selectedVehicleGroup.tags.find((t) => t.tagCode !== discardTagCode) ||
      selectedVehicleGroup.tags[0];
    setClaiming(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/claim`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            linkToTagCode: survivingTag.tagCode,
            discardTagCode: replaceCode || undefined,
          }),
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not link sticker to vehicle.");
      }
      setClaiming(false);
      setJustActivated({
        tagCode,
        vehicleNumber: selectedVehicleGroup.vehicleNumber,
        vehicleLabel:
          selectedVehicleGroup.vehicleLabel ||
          selectedVehicleGroup.vehicleNumber,
        replacedTagCode: replaceCode || undefined,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to link sticker to vehicle."
      );
      setClaiming(false);
    }
  };

  const handleClaim = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanedNum = normalizeVehicleNumber(vehicleNumber);
    const phoneDigits = whatsappNumber.replace(/\D/g, "");
    if (!user || !cleanedNum) return;
    if (!VEHICLE_NUMBER_RE.test(cleanedNum)) {
      setError(
        "Enter a valid vehicle number (e.g. KA01AB1234 or 22BH1234AA)."
      );
      return;
    }
    const existingMatch = groupedExistingVehicles.find(
      (g) => g.vehicleNumber === cleanedNum
    );
    if (existingMatch) {
      setClaimMode("link");
      setSelectedLinkVehicle(existingMatch.vehicleNumber);
      setDiscardTagCode("");
      setError(
        `${cleanedNum} is already in your account (${existingMatch.tags.length}/2 QRs). Link or replace a QR for it below.`
      );
      return;
    }
    if (phoneDigits.length < 10) {
      setError("Please enter a valid 10-digit WhatsApp / phone number.");
      return;
    }
    if (showIce && !iceContactName.trim()) {
      setError(
        "Please enter an emergency contact name (or turn off Emergency Contact)."
      );
      return;
    }
    if (showIce && iceContactPhone.replace(/\D/g, "").length < 10) {
      setError(
        "Please enter a valid 10-digit emergency phone number (or turn off Emergency Contact)."
      );
      return;
    }
    if (showIce && arePhoneNumbersSame(whatsappNumber, iceContactPhone)) {
      setError(
        "Emergency (ICE) contact number cannot be the same as your vehicle contact number. Please use a family member or friend's number."
      );
      return;
    }
    setClaiming(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/claim`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            vehicleNumber: cleanedNum,
            vehicleLabel: vehicleLabel.trim() || undefined,
            whatsappNumber: whatsappNumber.trim(),
            showPhone: !privacyMode,
            showIce,
            iceContactName: iceContactName.trim() || undefined,
            iceContactPhone: iceContactPhone.trim() || undefined,
          }),
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not activate tag.");
      }
      setClaiming(false);
      setJustActivated({
        tagCode,
        vehicleNumber: cleanedNum,
        vehicleLabel: vehicleLabel.trim() || cleanedNum,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to claim tag.");
      setClaiming(false);
    }
  };

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-xl px-5 py-8 sm:px-6">
        {loading ? (
          <div className="flex min-h-[45vh] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
          </div>
        ) : error && !tagData ? (
          <div className="rounded-3xl border border-red-500/30 bg-zinc-900/80 p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-red-400" />
            <h1 className="mt-3 text-xl font-extrabold text-white">
              Tag Not Found
            </h1>
            <p className="mt-1 text-sm text-zinc-400">{error}</p>
            {tagCode && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-zinc-700/90 bg-zinc-950/90 px-4 py-2.5">
                <span className="text-[11px] font-semibold text-zinc-400">
                  Tag Code:
                </span>
                <span className="font-mono text-sm font-extrabold tracking-wider text-[#F5DC84]">
                  {tagCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      void navigator.clipboard.writeText(tagCode);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1800);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-bold text-[#F5DC84] hover:bg-[#D4AF37]/20"
                  title="Copy tag code"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/awareness"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950"
              >
                <HeartPulse className="h-4 w-4" />
                <span>Open Emergency Care</span>
              </Link>
              <Link
                href="/help"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:border-[#D4AF37]/50"
              >
                <span>Need Help?</span>
              </Link>
            </div>
          </div>
        ) : justActivated ? (
          <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-zinc-900/95 to-zinc-950 p-6 sm:p-8">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/35">
                <CheckCircle2 className="h-8 w-8 text-emerald-400" />
              </div>
              <p className="mt-3 text-[11px] font-extrabold tracking-widest text-emerald-300 uppercase">
                Sticker Activated &bull; Ready to Stick
              </p>
              <h1 className="mt-1.5 text-2xl font-black text-white">
                {justActivated.vehicleLabel} is Live!
              </h1>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {justActivated.vehicleNumber} &bull; Sticker{" "}
                {justActivated.tagCode}
              </p>
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-zinc-300">
                Peel and stick it cleanly inside your windshield or visor.
                {justActivated.replacedTagCode
                  ? ` Your previous QR (${justActivated.replacedTagCode}) has been deactivated — only this physical sticker is active now.`
                  : " Anyone who scans it can alert you immediately without needing an app."}
              </p>
            </div>

            {!hasPrivacyShield ? (
              <div className="mt-6 rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#D4AF37]/16 via-zinc-950 to-zinc-950 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-zinc-950">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-white">
                      Hide Your Phone Number Forever (₹99 One-Time)
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                      Right now scanners see your real phone &amp; WhatsApp
                      number. Unlock <strong className="text-[#F5DC84]">Privacy Shield</strong>{" "}
                      once to route calls privately &mdash; covers up to 3
                      vehicles (both Car &amp; Bike stickers in your pack).
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setPrivacyModalError(null);
                        setReviewingPackKind(null);
                        setPrivacyModalOpen(true);
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-4 py-2 text-xs font-extrabold text-zinc-950 transition hover:brightness-110"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Unlock Privacy Shield (₹99)</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {maskedCallerNumber && (
                  <SafeCallerContactCard
                    compact
                    callerNumber={maskedCallerNumber}
                    vcardUrl={callerVcardUrl}
                  />
                )}
                <p className="rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-center text-[11.5px] text-zinc-300">
                  Have a 2nd sticker in your pack (Bike / Car)? Scan it next
                  with your camera to link it too!
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/tag"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
              >
                <span>Go to My Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") window.location.reload();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-5 py-3 text-xs font-bold text-zinc-200 hover:border-zinc-600 hover:text-white"
              >
                <span>Preview Scanner View</span>
              </button>
            </div>
          </div>
        ) : tagData?.status === "unclaimed" ? (
          <div>
            {user && (
              <Link
                href="/tag"
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to My Vehicle Tags</span>
              </Link>
            )}
          <div className="rounded-3xl border border-[rgba(212,175,55,0.3)] bg-zinc-900/85 p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-bold text-[#D4AF37]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>STICKER {tagData.tagCode} &bull; READY TO ACTIVATE</span>
            </div>

            {(!user || (claimMode === "link" && groupedExistingVehicles.length > 0)) && (
              <>
                <h1 className="mt-4 text-2xl font-extrabold text-white">
                  Activate Your Vehicle Sticker
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {!user
                    ? "Sign in to link this physical sticker to your car or bike in 4 quick steps."
                    : "Attach this physical sticker to one of your vehicles, or add a new car/bike."}
                </p>
              </>
            )}

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            {!user ? (
              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3.5 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign in with Google to Activate</span>
              </button>
            ) : (
              <div className="mt-5">
                {groupedExistingVehicles.length > 0 && (
                  <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-950 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setClaimMode("link");
                        setError(null);
                      }}
                      className={`rounded-xl py-2 text-xs font-extrabold transition ${
                        claimMode === "link"
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Link to Existing Vehicle
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setClaimMode("new");
                        setClaimStep(1);
                        setError(null);
                      }}
                      className={`rounded-xl py-2 text-xs font-extrabold transition ${
                        claimMode === "new"
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Add as New Vehicle
                    </button>
                  </div>
                )}

                {claimMode === "link" && groupedExistingVehicles.length > 0 ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-zinc-300">
                        Select Vehicle (max 2 QR tags per vehicle)
                      </p>
                      {groupedExistingVehicles.map((g) => {
                        const isSelected =
                          selectedLinkVehicle === g.vehicleNumber;
                        return (
                          <button
                            key={g.vehicleNumber}
                            type="button"
                            onClick={() => {
                              setSelectedLinkVehicle(g.vehicleNumber);
                              setDiscardTagCode("");
                              setError(null);
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                              isSelected
                                ? "border-[#D4AF37] bg-[#D4AF37]/10"
                                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                            }`}
                          >
                            <div>
                              <p className="text-sm font-extrabold text-white">
                                {g.vehicleLabel || g.vehicleNumber}{" "}
                                <span className="font-mono text-xs text-zinc-400">
                                  ({g.vehicleNumber})
                                </span>
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-[#D4AF37]">
                                Active QRs:{" "}
                                {g.tags.map((t) => t.tagCode).join(", ")}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                g.tags.length >= 2
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-emerald-500/15 text-emerald-300"
                              }`}
                            >
                              {g.tags.length}/2 QRs
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {selectedVehicleGroup &&
                      selectedVehicleGroup.tags.length === 1 && (
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5">
                          <p className="text-[11px] font-extrabold text-zinc-200">
                            How should we attach sticker {tagData.tagCode}?
                          </p>
                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() => setSingleQrLinkMode("replace")}
                              className={`rounded-xl border p-3 text-left transition ${
                                singleQrLinkMode === "replace"
                                  ? "border-[#D4AF37] bg-[#D4AF37]/12 text-white"
                                  : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700"
                              }`}
                            >
                              <p className="text-xs font-extrabold">
                                Replace old QR ({selectedVehicleGroup.tags[0].tagCode})
                              </p>
                              <p className="mt-0.5 text-[10.5px] leading-snug text-zinc-400">
                                Best if you printed a temporary digital QR &mdash;
                                only this physical sticker stays active.
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSingleQrLinkMode("keep")}
                              className={`rounded-xl border p-3 text-left transition ${
                                singleQrLinkMode === "keep"
                                  ? "border-[#D4AF37] bg-[#D4AF37]/12 text-white"
                                  : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700"
                              }`}
                            >
                              <p className="text-xs font-extrabold">
                                Keep both active (2/2 QRs)
                              </p>
                              <p className="mt-0.5 text-[10.5px] leading-snug text-zinc-400">
                                Great for front + rear windshield or keeping a
                                spare backup QR.
                              </p>
                            </button>
                          </div>
                        </div>
                      )}

                    {selectedVehicleGroup &&
                      selectedVehicleGroup.tags.length >= 2 && (
                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
                          <p className="text-xs font-extrabold text-amber-200">
                            This vehicle already has 2 QR tags. Pick 1 to
                            replace with {tagData.tagCode}:
                          </p>
                          <div className="mt-2.5 grid grid-cols-2 gap-2">
                            {selectedVehicleGroup.tags.map((t) => (
                              <button
                                key={t.tagCode}
                                type="button"
                                onClick={() => setDiscardTagCode(t.tagCode)}
                                className={`rounded-xl border px-3 py-2 font-mono text-xs font-extrabold transition ${
                                  discardTagCode === t.tagCode
                                    ? "border-red-400 bg-red-500/20 text-red-200"
                                    : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500"
                                }`}
                              >
                                Replace {t.tagCode}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    <button
                      type="button"
                      disabled={
                        claiming ||
                        !selectedVehicleGroup ||
                        (selectedVehicleGroup.tags.length >= 2 &&
                          !discardTagCode)
                      }
                      onClick={handleLinkExisting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3.5 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      {claiming && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {selectedVehicleGroup &&
                        selectedVehicleGroup.tags.length >= 2
                          ? `Replace ${discardTagCode || "1"} with ${tagData.tagCode}`
                          : selectedVehicleGroup &&
                              selectedVehicleGroup.tags.length === 1 &&
                              singleQrLinkMode === "replace"
                            ? `Replace ${selectedVehicleGroup.tags[0].tagCode} with ${tagData.tagCode}`
                            : `Link ${tagData.tagCode} to ${selectedVehicleGroup?.vehicleLabel || selectedVehicleGroup?.vehicleNumber || "Vehicle"}`}
                      </span>
                    </button>
                  </div>
                ) : slotUsage && slotUsage.used >= slotUsage.max ? (
                  <div className="mt-2 rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-5 text-center">
                    <p className="text-sm font-extrabold text-[#D4AF37]">
                      Vehicle Limit Reached ({slotUsage.used} of {slotUsage.max})
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                      You&apos;ve registered all {slotUsage.max} vehicles on
                      your current plan (each vehicle allows up to 2 QRs). Add
                      +2 extra family vehicles from ₹49, or switch to{" "}
                      <strong>Link to Existing Vehicle</strong> to add or
                      replace a QR on an existing vehicle.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                      <Link
                        href="/tag?addSlots=1"
                        className="inline-flex items-center rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                      >
                        + Add Extra Vehicles (from ₹49)
                      </Link>
                      <Link
                        href="/tag?upgrade=1"
                        className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:border-[#D4AF37]/60"
                      >
                        View Privacy Shield Packs
                      </Link>
                    </div>
                  </div>
                ) : (
              <div className="mt-1">
                <span className="text-[11px] font-extrabold tracking-widest text-[#D4AF37] uppercase">
                  Step {claimStep} of 4
                </span>
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className={`h-1.5 rounded-full transition-all ${
                        n <= claimStep ? "bg-[#D4AF37]" : "bg-zinc-800"
                      }`}
                    />
                  ))}
                </div>

                {claimStep === 1 && (() => {
                  const normalizedClaimPlate = normalizeVehicleNumber(vehicleNumber);
                  const isPlateValid = VEHICLE_NUMBER_RE.test(normalizedClaimPlate);
                  return (
                    <div className="mt-6 space-y-4">
                      <div>
                        <h1 className="text-2xl font-extrabold text-white">
                          Which vehicle is this sticker for?
                        </h1>
                        <p className="mt-1 text-xs text-zinc-400">
                          Enter the registration number of the car or bike
                          you&apos;re putting sticker{" "}
                          <span className="font-mono font-bold text-[#F5DC84]">
                            {tagData.tagCode}
                          </span>{" "}
                          on.
                        </p>
                      </div>

                      <label className="block">
                        <span className="text-xs font-semibold text-zinc-300">
                          Vehicle Number *
                        </span>
                        <input
                          type="text"
                          autoFocus
                          value={vehicleNumber}
                          onChange={(e) => {
                            setError(null);
                            setVehicleNumber(e.target.value.toUpperCase());
                          }}
                          placeholder="e.g. KA01AB1234 or 22BH1234AA"
                          className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-sm uppercase text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                        />
                        {vehicleNumber.trim().length > 0 && !isPlateValid && (
                          <span className="mt-1 block text-[11px] text-amber-400">
                            Enter a valid plate format (e.g. KA01AB1234 or
                            22BH1234AA).
                          </span>
                        )}
                      </label>

                      <div>
                        <span className="text-xs font-semibold text-zinc-300">
                          Who drives this? (Quick label for family vehicles)
                        </span>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {[
                            "My Car",
                            "My Bike",
                            "Dad's Car",
                            "Mom / Wife's Scooter",
                            "Family Vehicle",
                          ].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setVehicleLabel(preset)}
                              className={`rounded-full border px-3.5 py-1.5 text-[11px] font-extrabold transition ${
                                vehicleLabel === preset
                                  ? "border-[#F3D878] bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] text-zinc-950 shadow-[0_0_14px_rgba(212,175,55,0.35)]"
                                  : "border-[#D4AF37]/30 bg-gradient-to-r from-[#D4AF37]/12 via-[#F3D878]/8 to-[#D4AF37]/12 text-[#F5DC84] hover:border-[#D4AF37]/60 hover:from-[#D4AF37]/20 hover:to-[#D4AF37]/20"
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="block">
                        <span className="text-xs font-semibold text-zinc-300">
                          Vehicle Nickname (Optional)
                        </span>
                        <input
                          type="text"
                          value={vehicleLabel}
                          onChange={(e) => setVehicleLabel(e.target.value)}
                          placeholder="e.g. White Swift or Dad's Brezza"
                          className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                        />
                      </label>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          disabled={!isPlateValid}
                          onClick={() => {
                            const existingMatch = groupedExistingVehicles.find(
                              (g) => g.vehicleNumber === normalizedClaimPlate
                            );
                            if (existingMatch) {
                              setClaimMode("link");
                              setSelectedLinkVehicle(existingMatch.vehicleNumber);
                              setDiscardTagCode("");
                              setError(
                                `${normalizedClaimPlate} is already in your account (${existingMatch.tags.length}/2 QRs). Link or replace its QR below.`
                              );
                              return;
                            }
                            setError(null);
                            setClaimStep(2);
                          }}
                          className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                        >
                          <span>Next</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {claimStep === 2 && (
                  <div className="mt-6 space-y-4">
                    <div>
                      <h1 className="text-2xl font-extrabold text-white">
                        Where should sticker alerts go?
                      </h1>
                      <p className="mt-1 text-xs text-zinc-400">
                        Enter the driver&apos;s WhatsApp / phone number &mdash;
                        can be your parent&apos;s, spouse&apos;s, or your own
                        (hidden when Privacy Shield is ON).
                      </p>
                    </div>

                    <label className="block">
                      <span className="text-xs font-semibold text-zinc-300">
                        Driver&apos;s WhatsApp / Phone Number *
                      </span>
                      <input
                        type="tel"
                        autoFocus
                        required
                        value={whatsappNumber}
                        onChange={(e) => {
                          setError(null);
                          setWhatsappNumber(e.target.value);
                        }}
                        placeholder="e.g. +91 98765 43210"
                        className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                    {whatsappNumber.trim().length > 0 &&
                      whatsappNumber.replace(/\D/g, "").length < 10 && (
                        <p className="text-[11px] text-amber-300">
                          Enter at least 10 digits for a valid phone number.
                        </p>
                      )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setClaimStep(1)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        disabled={whatsappNumber.replace(/\D/g, "").length < 10}
                        onClick={() => {
                          setError(null);
                          setClaimStep(3);
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {claimStep === 3 && (
                  <div className="mt-6 space-y-4">
                    <div>
                      <h1 className="text-2xl font-extrabold text-white">
                        Add Emergency (ICE) Contact
                      </h1>
                      <p className="mt-1 text-xs text-zinc-400">
                        In an accident or urgent road emergency, passersby who
                        scan your sticker can reach a family member in 1 tap
                        (or switch off to skip).
                      </p>
                    </div>

                    <IceContactEditor
                      showIce={showIce}
                      onToggleShowIce={setShowIce}
                      contactName={iceContactName}
                      onChangeContactName={setIceContactName}
                      contactPhone={iceContactPhone}
                      onChangeContactPhone={setIceContactPhone}
                      driverPhone={whatsappNumber}
                      suggestions={collectIceSuggestions(
                        allMineTags,
                        whatsappNumber
                      )}
                    />

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setClaimStep(2)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          !isIceConfigValid(
                            showIce,
                            iceContactName,
                            iceContactPhone,
                            whatsappNumber
                          )
                        }
                        onClick={() => {
                          setError(null);
                          setClaimStep(4);
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {claimStep === 4 && (
                  <div className="mt-6 space-y-4">
                    <div>
                      <h1 className="text-2xl font-extrabold text-white">
                        Choose Privacy for Your Sticker
                      </h1>
                      <p className="mt-1 text-xs text-zinc-400">
                        Decide whether scanners see your real phone number or
                        call privately via Privacy Shield. You can change this
                        anytime.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#D4AF37]/12 via-zinc-950/90 to-zinc-950 p-4 text-xs text-zinc-200 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <strong className="text-sm text-[#F5DC84]">
                            Privacy Shield (Hide Phone &amp; WhatsApp)
                          </strong>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300">
                            {privacyMode
                              ? "ON — Your real mobile & WhatsApp number stay 100% hidden behind masked calls & private alerts."
                              : "OFF (Free Mode • ₹0) — Anyone who scans your sticker sees your real mobile & WhatsApp number."}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={privacyMode}
                          onClick={() => {
                            if (!privacyMode && !hasPrivacyShield) {
                              setError(null);
                              setPrivacyModalError(null);
                              setReviewingPackKind(null);
                              setPrivacyModalOpen(true);
                              return;
                            }
                            setPrivacyMode((prev) => !prev);
                          }}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                            privacyMode ? "bg-[#D4AF37]" : "bg-zinc-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                              privacyMode ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      {!hasPrivacyShield && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/25 bg-black/40 px-3 py-2.5">
                          <p className="text-[11px] text-zinc-300">
                            <strong className="text-[#F5DC84]">
                              Lifetime Privacy from ₹99
                            </strong>{" "}
                            &bull; Protects up to 3 vehicles (both Car &amp;
                            Bike stickers in your pack)
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              setPrivacyModalError(null);
                              setReviewingPackKind(null);
                              setPrivacyModalOpen(true);
                            }}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 transition hover:brightness-110"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>View Privacy Shield Packs</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {hasPrivacyShield && privacyMode && maskedCallerNumber && (
                      <SafeCallerContactCard
                        compact
                        callerNumber={maskedCallerNumber}
                        vcardUrl={callerVcardUrl}
                      />
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setClaimStep(3)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          claiming ||
                          !isIceConfigValid(
                            showIce,
                            iceContactName,
                            iceContactPhone,
                            whatsappNumber
                          )
                        }
                        onClick={() => void handleClaim()}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                      >
                        {claiming && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>Activate Sticker</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
                )}
              </div>
            )}
          </div>
          </div>
        ) : tagData?.status === "disabled" ? (
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-8 text-center">
            <Car className="mx-auto h-10 w-10 text-zinc-500" />
            <h1 className="mt-3 text-xl font-extrabold text-white">
              Tag Paused by Owner
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Alerts for {tagData.vehicleLabel || tagData.tagCode} are currently
              turned off.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active Driver Alert Card */}
            <div className="rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-bold text-[#D4AF37]">
                  <Car className="h-3.5 w-3.5" />
                  <span>{tagData?.vehicleLabel || tagData?.tagCode}</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    tagData?.contactPhone
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-[#D4AF37]/15 text-[#D4AF37]"
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>
                    {tagData?.contactPhone
                      ? "Direct & Private Options"
                      : "Privacy Protected"}
                  </span>
                </span>
              </div>

              {isOwner && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-white">
                      {tagData?.privacyProtected
                        ? "Privacy Mode ON"
                        : "Privacy Mode OFF"}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {tagData?.privacyProtected
                        ? "Phone & WhatsApp hidden from scanners."
                        : hasPrivacyShield
                          ? "Number visible below — toggle to hide."
                          : "Number visible. Enable Privacy Shield to hide."}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!hasPrivacyShield && !tagData?.privacyProtected && (
                      <button
                        type="button"
                        onClick={() => {
                          setPrivacyModalError(null);
                          setPrivacyModalOpen(true);
                        }}
                        className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-1 text-[10px] font-extrabold text-[#D4AF37] hover:bg-[#D4AF37]/25"
                      >
                        Unlock
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={togglingPrivacy}
                      onClick={handleToggleOwnerPrivacy}
                      aria-label="Toggle Privacy Mode"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        tagData?.privacyProtected
                          ? "bg-[#D4AF37]"
                          : "bg-zinc-700"
                      } disabled:opacity-50`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                          tagData?.privacyProtected
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {isOwner && (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-white">
                      <Moon className="h-3.5 w-3.5 text-indigo-300" />
                      <span>
                        {tagData?.dndActive
                          ? `DND Mode ON${
                              ownerTagRecord?.dndUntil
                                ? ` • until ${formatOwnerDndUntil(ownerTagRecord.dndUntil)}`
                                : ""
                            }`
                          : "DND Mode OFF"}
                      </span>
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {tagData?.dndActive
                        ? "Alerts & calls paused for this vehicle (ICE stays visible)."
                        : "Temporarily pause alerts & calls (10 min – 6 hrs)."}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingDnd}
                    onClick={() => {
                      if (tagData?.dndActive) {
                        handleSetOwnerDnd(0);
                      } else {
                        setDndMinutes(30);
                        setDndModalOpen(true);
                      }
                    }}
                    aria-label="Toggle DND Mode"
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                      tagData?.dndActive ? "bg-indigo-400" : "bg-zinc-700"
                    } disabled:opacity-50`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                        tagData?.dndActive ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              )}

              {tagData?.dndActive ? (
                <div className="mt-6 rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-5 text-center">
                  <Moon className="mx-auto h-10 w-10 text-indigo-300" />
                  <h1 className="mt-3 text-lg font-extrabold text-white">
                    Owner is currently in DND Mode
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    Parking alerts &amp; calls for this vehicle are temporarily
                    paused.
                    {tagData?.ice
                      ? " For urgent emergencies, please use the ICE Emergency Contact below."
                      : ""}
                  </p>
                </div>
              ) : alertSent ? (
                <div className="mt-6 text-center">
                  {alertSent === "call" && callEndNotice ? (
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15">
                      <PhoneOff className="h-6 w-6 text-amber-400" />
                    </div>
                  ) : (
                    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                  )}
                  <h1 className="mt-3 text-xl font-extrabold text-white">
                    {alertSent === "call" && callEndNotice
                      ? callEndNotice.title
                      : alertSent === "call"
                        ? "Private Callback Request Sent!"
                        : alertSent === "whatsapp"
                          ? "Private WhatsApp Alert Sent!"
                          : "Driver Alerted Privately!"}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-400">
                    {alertSent === "call" && callEndNotice
                      ? callEndNotice.subtitle
                      : "The vehicle owner has been notified via Healing Milestones without exposing anyone's phone number."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAlertSent(null);
                      setCallEndNotice(null);
                      setNote("");
                    }}
                    className="mt-5 rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    Send Another Alert
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-5">
                    <h1 className="text-lg font-extrabold text-white sm:text-xl">
                      Need to reach the driver?
                    </h1>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Call directly or send an instant alert below.
                    </p>
                  </div>

                  {error && (
                    <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                      {error}
                    </p>
                  )}

                  {/* 1. Primary Hero Call CTA — Front and Center */}
                  <div className="mt-4">
                    {callStatus !== "idle" && callTarget === "driver" ? (
                      <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/12 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-white">
                                {callStatus === "connecting"
                                  ? "Connecting private call..."
                                  : callStatus === "ringing"
                                    ? "Ringing driver..."
                                    : `Connected · 0:${String(
                                        callSecondsLeft
                                      ).padStart(2, "0")}`}
                              </p>
                              <p className="text-[11px] text-zinc-300">
                                Both phone numbers stay hidden
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={handleToggleMute}
                              aria-label={isMuted ? "Unmute" : "Mute"}
                              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                                isMuted
                                  ? "border-white/30 bg-white text-zinc-950"
                                  : "border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800"
                              }`}
                            >
                              {isMuted ? (
                                <MicOff className="h-4 w-4" />
                              ) : (
                                <Mic className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEndMaskedCall(true)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-red-500"
                            >
                              <PhoneOff className="h-3.5 w-3.5" />
                              <span>End</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : tagData?.contactPhone ? (
                      <a
                        href={`tel:${tagData.contactPhone}`}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-5 py-3.5 text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:brightness-105"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950/15">
                            <PhoneCall className="h-5 w-5" />
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-black leading-tight">
                              Call Driver Now
                            </p>
                            <p className="text-[11px] font-semibold text-zinc-900/75">
                              {isOwner
                                ? `Direct: ${tagData.contactPhone}`
                                : "Direct voice call"}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </a>
                    ) : tagData?.maskedCallAvailable !== false ? (
                      <button
                        type="button"
                        disabled={sendingChannel !== null || callStatus !== "idle"}
                        onClick={() => handleStartMaskedCall("driver")}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-5 py-3.5 text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:brightness-105 disabled:opacity-50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950/15">
                            <PhoneCall className="h-5 w-5" />
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-black leading-tight">
                              Call Driver Privately
                            </p>
                            <p className="text-[11px] font-semibold text-zinc-900/75">
                              Free masked call · Numbers stay 100% hidden
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-zinc-950/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide uppercase">
                          Private
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={sendingChannel !== null}
                        onClick={() => handleSendAlert("call")}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-4 py-3 text-left transition hover:bg-[#D4AF37]/20 disabled:opacity-50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#F5DC84]">
                            {sendingChannel === "call" ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <PhoneCall className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-white">
                              Request Private Callback
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              Sends an urgent call alert to the driver
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                      </button>
                    )}
                  </div>

                  {/* Divider */}
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-zinc-800" />
                    <span className="text-[10px] font-extrabold tracking-widest text-zinc-500 uppercase">
                      Or send an instant alert
                    </span>
                    <div className="h-px flex-1 bg-zinc-800" />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ALERT_REASONS.map((r) => {
                      const Icon = r.icon;
                      const active = selectedReason === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedReason(r.id)}
                          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white shadow-[0_0_16px_rgba(212,175,55,0.18)]"
                              : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? "text-[#D4AF37]" : "text-zinc-400"
                            }`}
                          />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={280}
                    placeholder="Add a quick note (optional, e.g. Gate 2 basement)..."
                    className="mt-3.5 w-full rounded-2xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />

                  {/* 2 & 3. Push Notification + WhatsApp side-by-side */}
                  <div className="mt-4 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={sendingChannel !== null}
                        onClick={() => handleSendAlert("notification")}
                        className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 py-3 text-center transition hover:bg-[#D4AF37]/20 disabled:opacity-50"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F5DC84]">
                          {sendingChannel === "notification" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <BellRing className="h-4 w-4" />
                          )}
                          <span>Notify Driver</span>
                        </div>
                        <span className="text-[10px] text-zinc-400">
                          Instant app push
                        </span>
                      </button>

                      {tagData?.contactPhone ? (
                        <a
                          href={`https://wa.me/${(() => {
                            const digits = tagData.contactPhone.replace(/\D/g, "");
                            return digits.length === 10 ? `91${digits}` : digits;
                          })()}?text=${encodeURIComponent(
                            `Healing Milestones Vehicle Alert (${
                              tagData.vehicleLabel || tagData.tagCode
                            }): ${
                              ALERT_REASONS.find((r) => r.id === selectedReason)
                                ?.label || "Vehicle alert"
                            }${note.trim() ? ` — ${note.trim()}` : ""}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-3 text-center transition hover:bg-emerald-500/20"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                            <MessageCircle className="h-4 w-4" />
                            <span>WhatsApp</span>
                          </div>
                          <span className="text-[10px] text-emerald-200/70">
                            {isOwner
                              ? `Direct: ${tagData.contactPhone}`
                              : "Direct message"}
                          </span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={sendingChannel !== null}
                          onClick={() => handleSendAlert("whatsapp")}
                          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-3 text-center transition hover:bg-emerald-500/20 disabled:opacity-50"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                            {sendingChannel === "whatsapp" ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <MessageCircle className="h-4 w-4" />
                            )}
                            <span>WhatsApp</span>
                          </div>
                          <span className="text-[10px] text-zinc-400">
                            Private relay
                          </span>
                        </button>
                      )}
                    </div>

                    <p className="pt-1 text-center text-[11px] text-zinc-500">
                      {tagData?.contactPhone
                        ? "Driver enabled direct WhatsApp & call for faster reach."
                        : "Privacy active — phone numbers are never shared."}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Optional ICE Card */}
            {tagData?.ice && (
              <div
                ref={iceSectionRef}
                id="ice-emergency-card"
                className="rounded-2xl border border-red-500/40 bg-gradient-to-b from-red-500/14 to-red-950/20 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-red-300 uppercase">
                    <HeartPulse className="h-4 w-4" />
                    <span>In Case of Emergency (ICE)</span>
                  </p>
                  <span className="rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 text-[10px] font-bold text-red-200">
                    Emergencies Only
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-red-100/80">
                  Please call this family contact only in a genuine accident or
                  medical emergency — use the driver options above for parking
                  issues.
                </p>

                <div className="mt-4">
                  {callStatus !== "idle" && callTarget === "ice" ? (
                    <div className="rounded-2xl border border-red-500/50 bg-red-500/20 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-white">
                              {callStatus === "connecting"
                                ? "Connecting emergency call..."
                                : callStatus === "ringing"
                                  ? "Ringing emergency contact..."
                                  : `Emergency Connected · 0:${String(
                                      callSecondsLeft
                                    ).padStart(2, "0")}`}
                            </p>
                            <p className="text-[11px] text-red-100/80">
                              Both phone numbers stay hidden
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={handleToggleMute}
                            aria-label={isMuted ? "Unmute" : "Mute"}
                            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                              isMuted
                                ? "border-white/30 bg-white text-zinc-950"
                                : "border-red-300/30 bg-red-950/60 text-white hover:bg-red-900/70"
                            }`}
                          >
                            {isMuted ? (
                              <MicOff className="h-4 w-4" />
                            ) : (
                              <Mic className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEndMaskedCall(true)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-red-500"
                          >
                            <PhoneOff className="h-3.5 w-3.5" />
                            <span>End</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : tagData.ice.maskedCallAvailable ? (
                    <button
                      type="button"
                      disabled={callStatus !== "idle"}
                      onClick={() => handleStartMaskedCall("ice")}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-red-600 px-5 py-3.5 text-white shadow-lg shadow-red-600/25 transition hover:bg-red-500 disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                          <PhoneCall className="h-4 w-4" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-black leading-tight">
                            Call Emergency Contact
                          </p>
                          <p className="text-[11px] font-medium text-red-100/85">
                            Masked private call · Numbers hidden
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>
                  ) : tagData.ice.contactPhone ? (
                    <a
                      href={`tel:${tagData.ice.contactPhone}`}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-red-600 px-5 py-3.5 text-white shadow-lg shadow-red-600/25 transition hover:bg-red-500"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                          <PhoneCall className="h-4 w-4" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-black leading-tight">
                            Call Emergency Contact
                          </p>
                          <p className="text-[11px] font-medium text-red-100/85">
                            Direct emergency phone call
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </a>
                  ) : (
                    <div className="rounded-xl border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-red-200/90">
                      Masked emergency call credits are currently unavailable —
                      please send an urgent alert above to notify the owner
                      immediately.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Invite / Personal Dashboard Card (Above Emergency Care) */}
            <div className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#D4AF37]/12 via-zinc-900/90 to-zinc-950 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-[#D4AF37] uppercase">
                    {user ? "Your Vehicle Tags" : "For Your Own Car or Bike"}
                  </p>
                  <h2 className="mt-1 text-base font-extrabold text-white">
                    {!user
                      ? "Protect Your Vehicle Too — Free QR Tag"
                      : myTagsCount === 0
                        ? "Create Your Own Free Vehicle Tag"
                        : `Manage Your Vehicle Tags${
                            myTagsCount !== null ? ` (${myTagsCount})` : ""
                          }`}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-300">
                    {!user
                      ? "Create your printable windshield QR in 30 seconds. Get instant alerts & keep your number private with Privacy Shield."
                      : myTagsCount === 0
                        ? "You haven't created a tag yet. Generate your free windshield QR in 30 seconds."
                        : "Open your dashboard to view alerts, print windshield cards, or manage Privacy Shield."}
                  </p>
                </div>
                <Link
                  href={user && myTagsCount === 0 ? "/tag/new" : "/tag"}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
                >
                  <span>
                    {!user
                      ? "Get Your Free Tag"
                      : myTagsCount === 0
                        ? "Create Tag"
                        : "Go to Dashboard"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Healing Milestones Emergency Care Tie-In */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#D4AF37] uppercase">
                    Powered by Healing Milestones
                  </p>
                  <h2 className="mt-1 text-base font-bold text-white">
                    Roadside Emergency? Open First-Aid &amp; CPR Coach
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Free step-by-step voice guides &amp; 110 BPM CPR metronome.
                  </p>
                </div>
                <HeartPulse className="h-8 w-8 shrink-0 text-[#D4AF37]" />
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  href="/awareness"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-4 py-2 text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37]/25"
                >
                  <span>Open Emergency Care</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Privacy Shield Upgrade Bottomsheet (Owner Preview) */}
      {privacyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-t border-[#D4AF37]/30 bg-zinc-950 shadow-[0_24px_80px_-20px_rgba(212,175,55,0.22)] sm:max-h-[92vh] sm:rounded-3xl sm:border sm:border-[#D4AF37]/25">
            {/* Golden Gradient Header */}
            <div className="border-b border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/22 via-[#D4AF37]/10 to-zinc-950 px-4 pt-2.5 pb-3.5 sm:px-6 sm:py-4">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#D4AF37]/35 sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] ring-1 ring-[#D4AF37]/40 sm:h-10 sm:w-10 sm:rounded-2xl">
                    <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-black leading-tight tracking-tight text-white sm:text-lg">
                      Unlock Privacy Shield
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-300/85">
                      One Privacy Shield protects up to 8 family vehicles —
                      lifetime Push &amp; WhatsApp privacy + masked calls.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewingPackKind(null);
                    setPrivacyModalOpen(false);
                  }}
                  className="shrink-0 rounded-full bg-zinc-900/70 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white sm:p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-3.5 pt-3.5 pb-6 sm:p-5">
            {privacyModalError && (
              <p className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {privacyModalError}
              </p>
            )}

            {reviewingPackKind ? (
              <DigitalPackInvoice
                packKind={reviewingPackKind}
                isUpgrade={hasPrivacyShield}
                loading={purchasingPackKind === reviewingPackKind}
                onBack={() => {
                  setPrivacyModalError(null);
                  setReviewingPackKind(null);
                }}
                onConfirmPay={() => handleBuyPrivacyPack(reviewingPackKind)}
              />
            ) : (
              <>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/45 px-2.5 py-2 text-[10.5px] text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                Hides phone &amp; WhatsApp
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                Unanswered calls = ₹0
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                Never expires
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {[
                {
                  kind: "privacy_starter",
                  name: "Shield Plus",
                  shortName: "Plus",
                  mrp: "₹149",
                  price: "₹99",
                  badge: "Save ₹50",
                  badgeTone: "emerald",
                  slotsCount: "3",
                  callsCount: "20",
                  qrCap: "Up to 6 QR tags (2/vehicle)",
                },
                {
                  kind: "privacy_plus",
                  name: "Shield Pro",
                  shortName: "Pro",
                  mrp: "₹349",
                  price: "₹199",
                  badge: "Most Popular",
                  badgeTone: "gold",
                  slotsCount: "5",
                  callsCount: "75",
                  qrCap: "Up to 10 QR tags (2/vehicle)",
                },
                {
                  kind: "privacy_pro",
                  name: "Shield Ultra",
                  shortName: "Ultra",
                  mrp: "₹799",
                  price: "₹449",
                  badge: "44% OFF",
                  badgeTone: "emerald",
                  slotsCount: "8",
                  callsCount: "200",
                  qrCap: "Up to 16 QR tags (2/vehicle)",
                },
              ].map((pack) => {
                const isFeatured = pack.kind === "privacy_plus";
                return (
                <div
                  key={pack.kind}
                  className={`rounded-2xl border p-3.5 transition ${
                    isFeatured
                      ? "border-[#D4AF37]/70 bg-gradient-to-b from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_28px_-12px_rgba(212,175,55,0.45)]"
                      : "border-zinc-800 bg-zinc-900/65"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                    <span className="text-sm font-extrabold text-white">
                      {pack.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        pack.badgeTone === "gold"
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {pack.badge}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="min-w-[84px] shrink-0">
                      <span className="block text-[11px] font-semibold leading-none text-zinc-500 line-through">
                        {pack.mrp}
                      </span>
                      <span className="mt-0.5 block text-[28px] font-black leading-none tracking-tight text-white">
                        {pack.price}
                      </span>
                      <span className="mt-1 block text-[10px] font-medium text-zinc-400">
                        one-time
                      </span>
                    </div>

                    <div
                      className={`grid flex-1 grid-cols-2 divide-x rounded-xl border px-1.5 py-2.5 text-center ${
                        isFeatured
                          ? "divide-[#D4AF37]/25 border-[#D4AF37]/35 bg-zinc-950/85"
                          : "divide-zinc-800 border-zinc-800/90 bg-zinc-950/80"
                      }`}
                    >
                      <div className="px-1">
                        <p
                          className={`text-xl font-black leading-none tracking-tight ${
                            isFeatured ? "text-[#D4AF37]" : "text-white"
                          }`}
                        >
                          {pack.callsCount}
                        </p>
                        <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                          Masked Calls
                        </p>
                      </div>
                      <div className="px-1">
                        <p className="text-xl font-black leading-none tracking-tight text-white">
                          {pack.slotsCount}
                        </p>
                        <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                          Vehicles
                        </p>
                      </div>
                    </div>
                  </div>

                  <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                    {[
                      pack.qrCap,
                      "Lifetime Push & WhatsApp privacy",
                      "Separate driver & ICE per vehicle",
                    ].map((pt) => (
                      <li
                        key={pt}
                        className="flex items-center gap-2 text-[11px] text-zinc-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={purchasingPackKind !== null}
                    onClick={() => {
                      setPrivacyModalError(null);
                      setReviewingPackKind(pack.kind);
                    }}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-extrabold transition disabled:opacity-50 ${
                      isFeatured
                        ? "bg-[#D4AF37] text-zinc-950 hover:bg-[#e8c755]"
                        : "border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-zinc-950"
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Select {pack.shortName}</span>
                  </button>
                </div>
                );
              })}
            </div>
              </>
            )}
            </div>
          </div>
        </div>
      )}
      {/* Owner DND Mode Timer Bottomsheet */}
      {dndModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    Enable DND Mode
                  </h2>
                  <p className="text-[11px] font-semibold text-indigo-300">
                    {tagData?.vehicleLabel || tagData?.tagCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDndModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              Temporarily pauses parking alerts &amp; calls for all QRs on this
              vehicle. Auto-resumes automatically (Emergency ICE stays visible).
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {DND_OPTIONS.map((opt) => {
                const active = dndMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setDndMinutes(opt.minutes)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                      active
                        ? "border-indigo-400 bg-indigo-500/20 text-white"
                        : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDndModalOpen(false)}
                className="rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingDnd}
                onClick={() => handleSetOwnerDnd(dndMinutes)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-indigo-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-400 disabled:opacity-50"
              >
                {savingDnd ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
                <span>
                  Turn On DND (
                  {DND_OPTIONS.find((o) => o.minutes === dndMinutes)?.label})
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* First-Time Privacy Shield Activation: Save Caller Contact Modal */}
      {firstTimePrivacyActivated && maskedCallerNumber && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-emerald-500/40 bg-zinc-950 p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            </div>
            <h3 className="mt-4 text-lg font-black text-white">
              Privacy Shield Activated!
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              Your number is now hidden on this tag. Save our caller contact so
              masked vehicle &amp; emergency calls show as Healing Milestones.
            </p>
            <div className="mt-4 text-left">
              <SafeCallerContactCard
                compact
                callerNumber={maskedCallerNumber}
                vcardUrl={callerVcardUrl}
              />
            </div>
            <button
              type="button"
              onClick={() => setFirstTimePrivacyActivated(false)}
              className="mt-5 w-full rounded-full bg-[#D4AF37] py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </AwarenessShell>
  );
}
