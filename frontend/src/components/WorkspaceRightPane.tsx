import { Button } from "@usalyt/ui/button";
import { Badge } from "@usalyt/ui/badge";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@usalyt/ui/resizable";
import { ScrollArea } from "@usalyt/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@usalyt/ui/tabs";
import { BarChart3, BookOpen, FilterX, Map as MapIcon, Route } from "lucide-react";
import { useState } from "react";
import { CatalogPanel } from "@/components/CatalogPanel";
import { ExcludedList } from "@/components/ExcludedList";
import { ItineraryTimeline } from "@/components/ItineraryTimeline";
import { MapView } from "@/components/MapView";
import { SolverComparison } from "@/components/SolverComparison";
import { type DetailTab, useSessionStore } from "@/store/useSessionStore";

interface WorkspaceRightPaneProps {
  compact?: boolean;
}

function DetailTabsDeck({ compact = false }: WorkspaceRightPaneProps) {
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const itinerary = useSessionStore((s) => s.itinerary);
  const comparison = useSessionStore((s) => s.comparison);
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
      <div className="shrink-0 border-b border-border bg-card px-2 pt-1 sm:px-4">
        <TabsList
          aria-label="Detalles de la ruta"
          className="grid h-auto w-full grid-cols-4 gap-0.5"
        >
          <TabsTrigger value="itinerary" className="min-w-0 gap-1 px-0.5 py-2 sm:gap-1.5">
            <Route className="hidden h-3.5 w-3.5 sm:block" />
            <span className="whitespace-normal text-center">
              {compact ? "Paradas" : "Itinerario"}
            </span>
            {!compact && stopsCount > 0 && (
              <Badge variant="default" className="ml-0.5 h-4 px-1.5 tabular-nums text-[10px]">
                {stopsCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="excluded" className="min-w-0 gap-1 px-0.5 py-2 sm:gap-1.5">
            <FilterX className="hidden h-3.5 w-3.5 sm:block" />
            <span className="whitespace-normal text-center">
              {compact ? "Omitidos" : "Descartados"}
            </span>
            {!compact && excludedCount > 0 && (
              <Badge variant="neutral" className="ml-0.5 h-4 px-1.5 tabular-nums text-[10px]">
                {excludedCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="catalog" className="min-w-0 gap-1 px-0.5 py-2 sm:gap-1.5">
            <BookOpen className="hidden h-3.5 w-3.5 sm:block" />
            <span className="whitespace-normal text-center">
              {compact ? "Lugares" : "Catálogo"}
            </span>
            {!compact && catalogCount > 0 && (
              <Badge variant="outline" className="ml-0.5 h-4 px-1.5 tabular-nums text-[10px]">
                {catalogCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="comparison" className="min-w-0 gap-1 px-0.5 py-2 sm:gap-1.5">
            <BarChart3 className="hidden h-3.5 w-3.5 sm:block" />
            <span className="whitespace-normal text-center">Demo</span>
            {!compact && comparison.length > 0 && (
              <Badge variant="neutral" className="ml-0.5 h-4 px-1.5 tabular-nums text-[10px]">
                {comparison.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">
          <TabsContent value="itinerary" className="mt-0">
            <ItineraryTimeline />
            {compact && !itinerary && (
              <Button type="button" className="mt-3" onClick={() => setMobilePane("chat")}>
                Planear en el chat
              </Button>
            )}
          </TabsContent>
          <TabsContent value="excluded" className="mt-0">
            <ExcludedList />
          </TabsContent>
          <TabsContent value="comparison" className="mt-0">
            <SolverComparison />
          </TabsContent>
          <TabsContent value="catalog" className="mt-0">
            <CatalogPanel />
          </TabsContent>
        </div>
      </ScrollArea>
    </Tabs>
  );
}

export function WorkspaceRightPane({ compact = false }: WorkspaceRightPaneProps) {
  const [showMap, setShowMap] = useState(false);
  const stopCount = useSessionStore((s) => s.itinerary?.stops.length ?? 0);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);

  if (compact) {
    return (
      <section aria-label="Mi ruta" className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-card px-3 py-2">
          <div>
            <h1 className="text-base font-semibold leading-tight">
              {showMap ? "Mapa del recorrido" : "Tu itinerario"}
            </h1>
            {stopCount > 0 && (
              <p className="text-xs text-muted-foreground">
                {stopCount} {stopCount === 1 ? "parada" : "paradas"}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 gap-1.5"
            onClick={() => {
              if (showMap) setActiveTab("itinerary");
              setShowMap(!showMap);
            }}
          >
            {showMap ? <Route aria-hidden /> : <MapIcon aria-hidden />}
            {showMap ? "Ver itinerario" : "Ver mapa"}
          </Button>
        </div>
        <div className="min-h-0 flex-1">{showMap ? <MapView /> : <DetailTabsDeck compact />}</div>
      </section>
    );
  }

  return (
    <section aria-label="Mapa e inspección de ruta" className="h-full min-h-0 w-full">
      <ResizablePanelGroup direction="vertical" className="h-full w-full">
        <ResizablePanel defaultSize={52} minSize={28} maxSize={76}>
          <MapView />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={48} minSize={24}>
          <DetailTabsDeck />
        </ResizablePanel>
      </ResizablePanelGroup>
    </section>
  );
}
