import type React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { useChatbotVisibility } from '@/contexts/ChatbotVisibilityContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/hooks/useAuth';
import {
  useCoachesAvailable,
  useCoachUnread,
} from '@/hooks/Coaches/useCoaches';
import { useActiveAIService } from '@/hooks/AI/useAIServiceSettings';

import { useTranslation } from 'react-i18next';
const BUTTON_SIZE = 56; // 14 * 4 = 56px (w-14)
const MINIMIZED_SIZE = 24;
const EDGE_MARGIN = 16;
const MOBILE_DOCK_CLEARANCE = 76; // Stacks cleanly above the 56px floating + button
const STORAGE_KEY = 'chatbot_button_state';
const MINIMIZE_THRESHOLD = 20; // How close to edge before auto-minimizing on drag

type SnappedEdge = 'left' | 'right';

interface ButtonState {
  y: number;
  edge: SnappedEdge;
  minimized: boolean;
}

const DraggableChatbotButton: React.FC = () => {
  const { t } = useTranslation();
  const { toggleChat, isChatOpen, openCoachChat } = useChatbotVisibility();
  const { user } = useAuth();
  const [buttonState, setButtonState] = useState<ButtonState>(() => {
    const mobileViewport =
      typeof window !== 'undefined' && window.innerWidth < 768;
    const bottomMargin = mobileViewport
      ? EDGE_MARGIN + MOBILE_DOCK_CLEARANCE
      : EDGE_MARGIN;
    const defaultY = window.innerHeight - BUTTON_SIZE - bottomMargin;

    const defaultState: ButtonState = {
      y: defaultY,
      edge: 'right',
      minimized: false,
    };

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ButtonState;
        const maxY = window.innerHeight - BUTTON_SIZE - bottomMargin;
        return {
          ...parsed,
          y: Math.min(Math.max(EDGE_MARGIN, parsed.y), maxY),
        };
      } catch {
        return defaultState;
      }
    }

    return defaultState;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [hasAppeared, setHasAppeared] = useState(false); // For entrance animation
  const [isRestoring, setIsRestoring] = useState(false); // For restore from minimized animation

  const hasDragged = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const { data: activeService } = useActiveAIService(!!user);

  // Berechneter Wert statt State
  const hasAiProvider = !!(
    activeService && Object.keys(activeService).length > 0
  );
  // Coaches can leave messages even where no AI provider is set up.
  const coachesAvailable = useCoachesAvailable();
  const { data: coachUnread } = useCoachUnread();
  const unreadCount = coachesAvailable ? (coachUnread?.total ?? 0) : 0;
  const showButton = hasAiProvider || coachesAvailable;
  const newestUnreadCoachId = coachesAvailable
    ? [...(coachUnread?.by_coach ?? [])].sort((a, b) =>
        b.latest_at.localeCompare(a.latest_at)
      )[0]?.coach_id
    : undefined;

  // Calculate actual position based on state
  const getPosition = useCallback(() => {
    const size = buttonState.minimized ? MINIMIZED_SIZE : BUTTON_SIZE;
    if (isDragging) {
      return dragPosition;
    }
    return {
      x:
        buttonState.edge === 'right'
          ? window.innerWidth - size - EDGE_MARGIN
          : EDGE_MARGIN,
      y: buttonState.y,
    };
  }, [buttonState, isDragging, dragPosition]);

  // Calculate max Y position within viewport (reserving bottom clearance above
  // the mobile floating dock + button on narrow screens)
  const getMaxY = useCallback(
    (minimized: boolean) => {
      const size = minimized ? MINIMIZED_SIZE : BUTTON_SIZE;
      const bottomMargin = isMobile
        ? EDGE_MARGIN + MOBILE_DOCK_CLEARANCE
        : EDGE_MARGIN;
      return window.innerHeight - size - bottomMargin;
    },
    [isMobile]
  );

  // Handle window resize and viewport mode switches
  useEffect(() => {
    const clampToViewport = () => {
      setButtonState((prev: ButtonState) => {
        const maxY = getMaxY(prev.minimized);
        const clamped = Math.min(Math.max(EDGE_MARGIN, prev.y), maxY);
        return clamped === prev.y ? prev : { ...prev, y: clamped };
      });
    };

    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, [getMaxY]);

  // AI Provider check

  // Trigger entrance animation after provider check
  useEffect(() => {
    if (showButton && !hasAppeared) {
      // Small delay to ensure position is set before animating in
      const timer = setTimeout(() => setHasAppeared(true), 100);
      return () => clearTimeout(timer);
    }
  }, [showButton, hasAppeared]);

  // Snap to nearest edge (auto-minimize if dragged very close to edge on mobile)
  const snapToEdge = useCallback(
    (x: number, y: number) => {
      const centerX = x + BUTTON_SIZE / 2;
      const screenCenterX = window.innerWidth / 2;
      const edge: SnappedEdge = centerX > screenCenterX ? 'right' : 'left';

      // Check if dragged very close to edge - auto-minimize on mobile
      const isNearLeftEdge = x < MINIMIZE_THRESHOLD;
      const isNearRightEdge =
        x > window.innerWidth - BUTTON_SIZE - MINIMIZE_THRESHOLD;
      const shouldMinimize =
        isMobile &&
        !buttonState.minimized &&
        (isNearLeftEdge || isNearRightEdge);

      const maxY = getMaxY(shouldMinimize || buttonState.minimized);
      const clampedY = Math.min(Math.max(EDGE_MARGIN, y), maxY);

      const newState: ButtonState = {
        y: clampedY,
        edge,
        minimized: shouldMinimize || buttonState.minimized,
      };

      setButtonState(newState);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    },
    [buttonState.minimized, getMaxY, isMobile]
  );

  // Drag handlers
  const updatePosition = useCallback(
    (clientX: number, clientY: number) => {
      if (!isDragging) return;

      if (
        Math.abs(clientX - (dragPosition.x + dragOffset.current.x)) > 5 ||
        Math.abs(clientY - (dragPosition.y + dragOffset.current.y)) > 5
      ) {
        hasDragged.current = true;
      }

      let newX = clientX - dragOffset.current.x;
      let newY = clientY - dragOffset.current.y;

      const size = buttonState.minimized ? MINIMIZED_SIZE : BUTTON_SIZE;
      const maxX = window.innerWidth - size;
      const maxY = getMaxY(buttonState.minimized);

      newX = Math.max(0, Math.min(newX, maxX));
      newY = Math.max(0, Math.min(newY, maxY));

      setDragPosition({ x: newX, y: newY });
    },
    [isDragging, dragPosition, buttonState.minimized, getMaxY]
  );

  const handleInteractionStart = (clientX: number, clientY: number) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setIsDragging(true);
      hasDragged.current = false;
      dragOffset.current = {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
      setDragPosition({ x: rect.left, y: rect.top });
    }
  };

  const handleInteractionEnd = useCallback(() => {
    if (isDragging && hasDragged.current) {
      snapToEdge(dragPosition.x, dragPosition.y);
    }
    setIsDragging(false);
  }, [isDragging, hasDragged, snapToEdge, dragPosition, setIsDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    handleInteractionStart(e.clientX, e.clientY);
    e.preventDefault();
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      updatePosition(e.clientX, e.clientY);
    },
    [updatePosition]
  );

  const handleMouseUp = useCallback(() => {
    handleInteractionEnd();
  }, [handleInteractionEnd]);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const touches = e.touches[0];
    if (e.touches.length === 1 && touches) {
      handleInteractionStart(touches.clientX, touches.clientY);
      e.preventDefault();
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      const touches = e.touches[0];

      if (e.touches.length === 1 && touches) {
        updatePosition(touches.clientX, touches.clientY);
      }
    },
    [updatePosition]
  );

  const handleClick = useCallback(() => {
    if (!hasDragged.current) {
      if (buttonState.minimized) {
        // Restore from minimized with animation
        setIsRestoring(true);
        const newState = { ...buttonState, minimized: false };
        setButtonState(newState);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
        // Reset restoring state after animation
        setTimeout(() => setIsRestoring(false), 300);
      } else {
        // With unread coach messages the chat opens on the newest one.
        if (!isChatOpen && newestUnreadCoachId)
          openCoachChat(newestUnreadCoachId);
        else toggleChat();
      }
    }
    hasDragged.current = false;
  }, [
    setIsRestoring,
    setButtonState,
    toggleChat,
    buttonState,
    isChatOpen,
    newestUnreadCoachId,
    openCoachChat,
  ]);
  const handleTouchEnd = useCallback(() => {
    if (isDragging) {
      handleInteractionEnd();
      if (!hasDragged.current) {
        handleClick();
      }
    }
  }, [isDragging, hasDragged, handleClick, handleInteractionEnd]);

  const handleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newState = { ...buttonState, minimized: true };
    setButtonState(newState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  };

  // Event listeners - attach both mouse and touch events for cross-device support
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    // Touch events on the element
    element.addEventListener('touchstart', handleTouchStart, {
      passive: false,
    });

    // Global touch events for drag tracking
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    // Global mouse events for drag tracking (mouse down is handled via React props)
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [
    handleMouseMove,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  ]);

  // While the chat panel is open it provides its own header controls (minimize
  // / close), so hide the floating launcher to avoid overlapping the panel.
  // On mobile viewports (< md), the Sparky AI button is docked cleanly with
  // the bottom navigation bar in MobileFloatingDock (matching the mobile app).
  if (isMobile || !showButton || isChatOpen) {
    return null;
  }

  const position = getPosition();
  const size = buttonState.minimized ? MINIMIZED_SIZE : BUTTON_SIZE;

  // Minimized state - small pill on edge
  if (buttonState.minimized) {
    return (
      <div
        ref={containerRef}
        className={`fixed z-50 bg-primary hover:bg-primary/90 text-primary-foreground
          transition-all duration-300 cursor-pointer shadow-lg touch-none
          ${buttonState.edge === 'right' ? 'rounded-l-full' : 'rounded-r-full'}
          ${hasAppeared ? 'opacity-100' : 'opacity-0'}`}
        style={{
          left: buttonState.edge === 'right' ? 'auto' : 0,
          right: buttonState.edge === 'right' ? 0 : 'auto',
          top: position.y,
          width: MINIMIZED_SIZE + 8,
          height: MINIMIZED_SIZE,
          padding: '4px',
        }}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        role="button"
        aria-label={t(
          'draggableChatbotButton.restoreAIChat',
          'Restore AI Chat'
        )}
      >
        <div className="w-full h-full flex items-center justify-center pointer-events-none">
          <div className="w-2 h-2 bg-primary-foreground rounded-full animate-pulse" />
        </div>
        {unreadCount > 0 && (
          <span
            data-testid="chatbot-unread-badge"
            className="absolute -top-1 left-0 h-3 w-3 rounded-full bg-destructive ring-2 ring-background"
          >
            <span className="sr-only">
              {t('coaches.thread.unread', '{{count}} unread', {
                count: unreadCount,
              })}
            </span>
          </span>
        )}
      </div>
    );
  }

  // Full button
  return (
    <div
      ref={containerRef}
      className={`group fixed z-50 touch-none cursor-pointer transition-all duration-300 ease-out
        ${hasAppeared ? 'opacity-100' : 'opacity-0'}`}
      style={{
        left: position.x,
        top: position.y,
        width: size,
        height: size,
        transform: isRestoring
          ? 'scale(1.15)'
          : hasAppeared
            ? 'scale(1)'
            : 'scale(0.75)',
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      role="button"
      aria-label={t('draggableChatbotButton.openAIChat', 'Open AI Chat')}
    >
      {/* Minimize button - only on desktop (mobile uses drag-to-edge) */}
      {!isChatOpen && !isMobile && (
        <button
          className={`absolute -top-1.5 ${buttonState.edge === 'right' ? '-left-1.5' : '-right-1.5'}
            w-6 h-6 bg-card text-muted-foreground hover:bg-destructive hover:text-destructive-foreground
            border border-border/80 rounded-full
            flex items-center justify-center
            opacity-0 group-hover:opacity-100 hover:opacity-100 focus-visible:opacity-100
            transition-opacity duration-200
            shadow-md z-10`}
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            handleMinimize(e);
          }}
          onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
          aria-label={t(
            'draggableChatbotButton.minimizeChatButton',
            'Minimize chat button'
          )}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {unreadCount > 0 && (
        <span
          data-testid="chatbot-unread-badge"
          className="absolute -right-0.5 -top-0.5 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground shadow-sm ring-2 ring-background"
        >
          <span aria-hidden>{unreadCount > 9 ? '9+' : unreadCount}</span>
          <span className="sr-only">
            {t('coaches.thread.unread', '{{count}} unread', {
              count: unreadCount,
            })}
          </span>
        </span>
      )}
      <div
        className={`w-full h-full rounded-full bg-primary text-primary-foreground shadow-lg ring-1 ring-black/10 dark:ring-white/15 flex items-center justify-center pointer-events-none transition-transform duration-200 ${
          isDragging ? 'scale-110' : 'group-hover:scale-105'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        </svg>
      </div>
    </div>
  );
};

export default DraggableChatbotButton;
