/* oxlint-disable jsx-a11y/prefer-tag-over-role -- The focusable window splitter is a widget, not a thematic rule. */
import { Toaster } from "@usalyt/ui/sonner";
import { BarChart3, BookOpen, Map as MapIcon, MessageSquare, Route } from "lucide-react";
import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { HeaderBar } from "@/components/HeaderBar";
import { PoiDrawer } from "@/components/PoiDrawer";
import { WorkspaceRightPane } from "@/components/WorkspaceRightPane";
import { createChatDraft } from "@/lib/routePreferences";
import { type DetailTab, useSessionStore } from "@/store/useSessionStore";

const MIN_GUIDE_WIDTH = 280;
const MAX_GUIDE_WIDTH = 640;
const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

function subscribeDesktop(onChange: () => void): () => void {
  const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function subscribeResize(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function getGuideMaxWidth(): number {
  return Math.min(MAX_GUIDE_WIDTH, Math.floor(window.innerWidth * 0.48));
}

function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => true);
}

export function App() {
  const isDesktop = useIsDesktop();
  const threadId = useSessionStore((s) => s.threadId);
  // Lives above both responsive branches. Reset/dispose only with the session or App.
  const chatSession = useMemo(() => ({ threadId, draft: createChatDraft() }), [threadId]);
  const chatDraft = chatSession.draft;
  useEffect(() => () => chatDraft.dispose(), [chatDraft]);
  const bootstrap = useSessionStore((s) => s.bootstrap);
  const mobilePane = useSessionStore((s) => s.mobilePane);
  const setMobilePane = useSessionStore((s) => s.setMobilePane);
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const [guideOpen, setGuideOpen] = useState(true);
  const [guideWidth, setGuideWidth] = useState(360);
  const guideRef = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; width: number } | null>(null);
  const maxGuideWidth = useSyncExternalStore(
    subscribeResize,
    getGuideMaxWidth,
    () => MAX_GUIDE_WIDTH
  );
  const resizeGuide = (width: number) =>
    setGuideWidth(Math.max(MIN_GUIDE_WIDTH, Math.min(maxGuideWidth, width)));
  const [sheetOpen, setSheetOpen] = useState(false);
  const guideVisible = isDesktop ? guideOpen : mobilePane === "chat";

  function openDetails(tab: DetailTab) {
    setActiveTab(tab);
    setMobilePane("map");
    setSheetOpen(true);
  }

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <div className="atlas flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <HeaderBar />
      <main
        className="atlas-workspace min-h-0 flex-1"
        data-guide={guideVisible}
        style={{ "--atlas-guide-width": `${guideWidth}px` } as CSSProperties}
      >
        <nav className="atlas-rail" aria-label="Navegación del atlas">
          <button
            type="button"
            aria-label="Guía"
            aria-pressed={guideVisible}
            aria-controls="atlas-guide"
            onClick={() =>
              isDesktop ? setGuideOpen(!guideOpen) : setMobilePane(guideVisible ? "map" : "chat")
            }
          >
            <MessageSquare aria-hidden />
            <span>Guía</span>
          </button>
          <button
            type="button"
            aria-label="Mapa"
            aria-pressed={(isDesktop || !guideVisible) && !sheetOpen}
            onClick={() => {
              setMobilePane("map");
              setSheetOpen(false);
            }}
          >
            <MapIcon aria-hidden />
            <span>Mapa</span>
          </button>
          <button
            type="button"
            aria-label="Itinerario"
            aria-pressed={sheetOpen && activeTab === "itinerary"}
            onClick={() => openDetails("itinerary")}
          >
            <Route aria-hidden />
            <span>Ruta</span>
          </button>
          <button
            type="button"
            aria-label="Catálogo"
            aria-pressed={sheetOpen && activeTab === "catalog"}
            onClick={() => openDetails("catalog")}
          >
            <BookOpen aria-hidden />
            <span>Lugares</span>
          </button>
          <button
            type="button"
            aria-label="Análisis"
            aria-pressed={sheetOpen && activeTab === "comparison"}
            onClick={() => openDetails("comparison")}
          >
            <BarChart3 aria-hidden />
            <span>Análisis</span>
          </button>
        </nav>
        <aside ref={guideRef} id="atlas-guide" className="atlas-guide" hidden={!guideVisible}>
          <ChatPanel key={threadId} draftState={chatDraft} />
        </aside>
        {isDesktop && guideVisible && (
          <div
            className="atlas-guide-separator"
            role="separator"
            tabIndex={0}
            aria-label="Ajustar ancho de la guía"
            aria-controls="atlas-guide"
            aria-orientation="vertical"
            aria-valuemin={MIN_GUIDE_WIDTH}
            aria-valuemax={maxGuideWidth}
            aria-valuenow={Math.min(guideWidth, maxGuideWidth)}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = {
                x: event.clientX,
                width: guideRef.current?.offsetWidth ?? guideWidth,
              };
            }}
            onPointerMove={(event) => {
              const start = drag.current;
              if (start && event.currentTarget.hasPointerCapture(event.pointerId)) {
                resizeGuide(start.width + event.clientX - start.x);
              }
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onKeyDown={(event) => {
              const width = guideRef.current?.offsetWidth ?? guideWidth;
              const next = {
                ArrowLeft: width - 24,
                ArrowRight: width + 24,
                Home: MIN_GUIDE_WIDTH,
                End: maxGuideWidth,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              resizeGuide(next);
            }}
          />
        )}
        <div className="atlas-map-frame" hidden={!isDesktop && guideVisible}>
          <WorkspaceRightPane open={sheetOpen} setOpen={setSheetOpen} />
        </div>
      </main>
      <PoiDrawer />
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}

export default App;
