/* oxlint-disable jsx-a11y/prefer-tag-over-role -- The focusable splitter is a widget, not a thematic rule. */
import { Button } from "@usalyt/ui/button";
import { Badge } from "@usalyt/ui/badge";
import { ScrollArea } from "@usalyt/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@usalyt/ui/tabs";
import { BookOpen, ChevronDown, FilterX, Route } from "lucide-react";
import { useRef, useState } from "react";
import { QUICK_PROMPT_CHIPS } from "@/data/presets";
import { formatUsd } from "@/lib/format";
import { CatalogPanel } from "@/components/CatalogPanel";
import { ExcludedList } from "@/components/ExcludedList";
import { ItineraryTimeline } from "@/components/ItineraryTimeline";
import { MapView } from "@/components/MapView";
import { SolverComparison } from "@/components/SolverComparison";
import { type DetailTab, useSessionStore } from "@/store/useSessionStore";

function AnalysisScenarios() {
  const send = useSessionStore((s) => s.sendMessage);
  const busy = useSessionStore((s) => s.isStreaming || s.isComparing);
  return (
    <div className="atlas-scenarios">
      <h2>Escenarios de prueba</h2>
      <p>Ejecutan una consulta de inmediato, sin usar tu borrador.</p>
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPT_CHIPS.map((chip) => (
          <Button
            key={chip.id}
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            className="h-auto whitespace-normal text-left"
            onClick={() =>
              void send({
                message: chip.prompt,
                overrideWheelchair: chip.wheelchair,
                overrideRain: chip.rain,
              })
            }
          >
            {chip.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

const MIN_SHEET_PERCENT = 28;
const MAX_SHEET_PERCENT = 82;

function DetailTabsDeck() {
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const itinerary = useSessionStore((s) => s.itinerary);
  const catalogCount = useSessionStore((s) => s.catalog.length);
  const setMobilePane = useSessionStore((s) => s.setMobilePane);

  const stopsCount = itinerary?.stops.length ?? 0;
  const excludedCount = itinerary?.excluded.length ?? 0;

  return (
    <Tabs
      value={activeTab}
      onValueChange={(val) => setActiveTab(val as DetailTab)}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="atlas-detail-nav">
        <TabsList aria-label="Detalles de la ruta" className="atlas-detail-tabs">
          <TabsTrigger value="itinerary" className="atlas-detail-tab">
            <Route aria-hidden className="atlas-detail-tab-icon" />
            <span className="whitespace-normal text-center">Itinerario</span>
            {stopsCount > 0 && (
              <Badge variant="default" className="atlas-detail-tab-count">
                {stopsCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="excluded" className="atlas-detail-tab">
            <FilterX aria-hidden className="atlas-detail-tab-icon" />
            <span className="whitespace-normal text-center">Fuera de esta ruta</span>
            {excludedCount > 0 && (
              <Badge variant="neutral" className="atlas-detail-tab-count">
                {excludedCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="catalog" className="atlas-detail-tab">
            <BookOpen aria-hidden className="atlas-detail-tab-icon" />
            <span className="whitespace-normal text-center">Catálogo</span>
            {catalogCount > 0 && (
              <Badge variant="outline" className="atlas-detail-tab-count">
                {catalogCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">
          <TabsContent value="itinerary" className="mt-0">
            <ItineraryTimeline />
            {!itinerary && (
              <Button
                type="button"
                className="mt-3 lg:hidden"
                onClick={() => setMobilePane("chat")}
              >
                Planear en el chat
              </Button>
            )}
          </TabsContent>
          <TabsContent value="excluded" className="mt-0">
            <ExcludedList />
          </TabsContent>
          <TabsContent value="catalog" className="mt-0">
            <CatalogPanel />
          </TabsContent>
        </div>
      </ScrollArea>
    </Tabs>
  );
}

export function WorkspaceRightPane({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
}) {
  const itinerary = useSessionStore((s) => s.itinerary);
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const stackRef = useRef<HTMLElement>(null);
  const resizeStart = useRef<{ y: number; percent: number; height: number } | null>(null);
  const [sheetPercent, setSheetPercent] = useState(46);

  function resizeSheet(percent: number) {
    setSheetPercent(Math.round(Math.min(MAX_SHEET_PERCENT, Math.max(MIN_SHEET_PERCENT, percent))));
  }

  const isAnalysis = activeTab === "comparison";
  const stopCount = itinerary?.stops.filter((stop) => !stop.is_lunch).length ?? 0;
  const heading = isAnalysis ? "Análisis" : activeTab === "catalog" ? "Catálogo" : "Tu recorrido";

  return (
    <section ref={stackRef} aria-label="Mapa y recorrido" className="atlas-map-stack">
      <div className="atlas-map">
        <MapView />
      </div>
      {open && (
        <div
          className="atlas-sheet-divider"
          role="separator"
          tabIndex={0}
          aria-label="Ajustar altura del panel inferior"
          aria-controls="atlas-sheet-body"
          aria-orientation="horizontal"
          aria-valuemin={MIN_SHEET_PERCENT}
          aria-valuemax={MAX_SHEET_PERCENT}
          aria-valuenow={sheetPercent}
          aria-valuetext={`${sheetPercent} % de la altura disponible`}
          onPointerDown={(event) => {
            const height = stackRef.current?.clientHeight;
            if (!height || !event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            resizeStart.current = { y: event.clientY, percent: sheetPercent, height };
          }}
          onPointerMove={(event) => {
            const start = resizeStart.current;
            if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
            resizeSheet(start.percent + (100 * (start.y - event.clientY)) / start.height);
          }}
          onLostPointerCapture={() => {
            resizeStart.current = null;
          }}
          onKeyDown={(event) => {
            const next = {
              ArrowUp: sheetPercent + 4,
              ArrowDown: sheetPercent - 4,
              Home: MIN_SHEET_PERCENT,
              End: MAX_SHEET_PERCENT,
            }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            resizeSheet(next);
          }}
        />
      )}
      {(open || itinerary) && (
        <section
          aria-label={heading}
          className="atlas-sheet"
          data-expanded={open}
          style={open ? { height: `${sheetPercent}%` } : undefined}
        >
          <button
            type="button"
            className="atlas-sheet-handle"
            aria-controls="atlas-sheet-body"
            aria-expanded={open}
            onClick={() => {
              if (!open) setActiveTab("itinerary");
              setOpen(!open);
            }}
          >
            <span>
              <strong>{open ? heading : "Tu recorrido"}</strong>
              {itinerary && (!open || !isAnalysis) && (
                <small>
                  {stopCount} {stopCount === 1 ? "parada" : "paradas"} · {itinerary.used_min} min ·{" "}
                  {formatUsd(itinerary.entry_cost_usd_per_person)} en entradas por persona
                </small>
              )}
            </span>
            <ChevronDown aria-hidden />
          </button>
          <div id="atlas-sheet-body" className="atlas-sheet-body" hidden={!open}>
            {open &&
              (isAnalysis ? (
                <ScrollArea className="h-full">
                  <div className="atlas-analysis space-y-4 p-4">
                    <SolverComparison />
                    <details className="atlas-analysis-presets">
                      <summary>Consultas de prueba</summary>
                      <AnalysisScenarios />
                    </details>
                  </div>
                </ScrollArea>
              ) : (
                <DetailTabsDeck />
              ))}
          </div>
        </section>
      )}
    </section>
  );
}
