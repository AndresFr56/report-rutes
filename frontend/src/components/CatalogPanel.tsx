import { Badge } from "@usalyt/ui/badge";
import { EmptyStateBlock } from "@usalyt/ui/blocks/empty-state-block";
import { Button } from "@usalyt/ui/button";
import { Card, CardContent, CardHeader } from "@usalyt/ui/card";
import { Input } from "@usalyt/ui/input";
import { Spinner } from "@usalyt/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@usalyt/ui/table";
import { Toggle } from "@usalyt/ui/toggle";
import { Accessibility, BookOpen, CloudRain, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { getCatalogPriceLabel } from "@/lib/catalogPresentation";
import { getPoiTypeLabel, POI_TYPE_LABELS } from "@/lib/format";
import { useSessionStore } from "@/store/useSessionStore";
import type { PoiType } from "@/types/api";

const FILTER_TYPES: Array<{ value: "all" | PoiType; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "iglesia_convento", label: POI_TYPE_LABELS.iglesia_convento },
  { value: "museo_grande", label: POI_TYPE_LABELS.museo_grande },
  { value: "museo_pequeno", label: POI_TYPE_LABELS.museo_pequeno },
  { value: "plaza", label: POI_TYPE_LABELS.plaza },
  { value: "centro_cultural", label: POI_TYPE_LABELS.centro_cultural },
  { value: "mercado", label: POI_TYPE_LABELS.mercado },
  { value: "teatro", label: POI_TYPE_LABELS.teatro },
  { value: "basilica", label: POI_TYPE_LABELS.basilica },
  { value: "monumento", label: POI_TYPE_LABELS.monumento },
];

function normalize(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CatalogPanel() {
  const catalog = useSessionStore((s) => s.catalog);
  const catalogLoading = useSessionStore((s) => s.catalogLoading);
  const catalogError = useSessionStore((s) => s.catalogError);
  const refreshCatalog = useSessionStore((s) => s.refreshCatalog);
  const openPoiDrawer = useSessionStore((s) => s.openPoiDrawer);

  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | PoiType>("all");
  const [onlyIndoor, setOnlyIndoor] = useState(false);
  const [onlyWheelchair, setOnlyWheelchair] = useState(false);

  const filtered = useMemo(() => {
    const qn = normalize(query.trim());
    return catalog.filter((poi) => {
      if (selectedType !== "all" && poi.poi_type !== selectedType) return false;
      if (onlyIndoor && !poi.indoor) return false;
      if (onlyWheelchair && !poi.wheelchair_reachable) return false;
      if (qn) {
        const matchName = normalize(poi.name).includes(qn);
        const matchId = normalize(poi.id).includes(qn);
        const matchAlias = poi.aliases.some((a) => normalize(a).includes(qn));
        const matchParish = normalize(poi.parish).includes(qn);
        if (!matchName && !matchId && !matchAlias && !matchParish) return false;
      }
      return true;
    });
  }, [catalog, onlyIndoor, onlyWheelchair, query, selectedType]);

  const clearFilters = () => {
    setQuery("");
    setSelectedType("all");
    setOnlyIndoor(false);
    setOnlyWheelchair(false);
  };
  const hasFilters = Boolean(query || selectedType !== "all" || onlyIndoor || onlyWheelchair);

  if (catalogLoading) {
    return (
      <Card>
        <CardContent className="p-5">
          <output className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Spinner size="sm" variant="primary" />
            <span>Cargando catálogo de atractivos del Centro Histórico...</span>
          </output>
        </CardContent>
      </Card>
    );
  }

  if (catalogError) {
    return (
      <Card>
        <CardContent className="space-y-3 p-4">
          <div aria-live="polite">
            <h3 className="text-sm font-semibold">Catálogo no disponible</h3>
            <p className="text-xs text-muted-foreground">
              No pudimos actualizar los atractivos. Puedes reintentar sin perder tu conversación ni
              tu ruta.
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => void refreshCatalog()}>
            Reintentar catálogo
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="space-y-2.5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                inputSize="sm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, alias o código ATR..."
                className="pl-8"
                aria-label="Filtrar catálogo de atractivos"
              />
            </div>

            <Toggle
              variant="outline"
              size="sm"
              pressed={onlyIndoor}
              onPressedChange={setOnlyIndoor}
              className="gap-1.5 text-xs"
            >
              <CloudRain className="h-3.5 w-3.5" />
              Bajo techo
            </Toggle>

            <Toggle
              variant="outline"
              size="sm"
              pressed={onlyWheelchair}
              onPressedChange={setOnlyWheelchair}
              className="gap-1.5 text-xs"
            >
              <Accessibility className="h-3.5 w-3.5" />
              Accesible
            </Toggle>
          </div>

          <div className="flex flex-wrap gap-1">
            {FILTER_TYPES.map((t) => {
              const active = selectedType === t.value;
              return (
                <Button
                  key={t.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => setSelectedType(t.value)}
                  aria-pressed={active}
                  className="h-6 px-2 text-[11px]"
                >
                  {t.label}
                </Button>
              );
            })}
          </div>
          {hasFilters && (
            <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/40 px-3.5 py-1.5 tabular-nums text-[11.5px] text-muted-foreground">
          Mostrando {filtered.length} de {catalog.length} atractivos en cobertura peatonal
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-4">
              <EmptyStateBlock
                icon={<BookOpen className="h-5 w-5" />}
                title={catalog.length === 0 ? "Catálogo vacío" : "Sin coincidencias"}
                description={
                  catalog.length === 0
                    ? "El catálogo se cargó, pero no hay atractivos en esta cobertura."
                    : "Ningún atractivo coincide con los filtros seleccionados."
                }
              />
              {catalog.length > 0 ? (
                <Button type="button" size="sm" variant="outline" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refreshCatalog()}
                >
                  Actualizar catálogo
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Atractivo</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Duración</TableHead>
                    <TableHead className="text-right">Entrada</TableHead>
                    <TableHead>Condiciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((poi) => (
                    <TableRow key={poi.id}>
                      <TableCell className="py-2">
                        <button
                          type="button"
                          onClick={() => void openPoiDrawer(poi.id)}
                          className="min-h-8 rounded-sm text-left text-[12.5px] font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {poi.name}
                        </button>
                        <div className="tabular-nums text-[11px] text-muted-foreground">
                          {poi.id} · {poi.parish}
                        </div>
                      </TableCell>
                      <TableCell className="py-2 text-xs text-muted-foreground">
                        {getPoiTypeLabel(poi.poi_type)}
                      </TableCell>
                      <TableCell className="py-2 text-right tabular-nums text-xs">
                        {poi.duration_min} min
                      </TableCell>
                      <TableCell className="py-2 text-right tabular-nums text-xs">
                        {getCatalogPriceLabel(poi)}
                      </TableCell>
                      <TableCell className="py-2">
                        <div className="flex flex-wrap gap-1">
                          {poi.indoor ? (
                            <Badge variant="neutral">Interior</Badge>
                          ) : (
                            <Badge variant="outline">Exterior</Badge>
                          )}
                          {poi.wheelchair_recommended && (
                            <Badge variant="cobalt">Recomendado silla</Badge>
                          )}
                          {poi.slope_zone && (
                            <Badge
                              variant="outline"
                              className="border-amber-signal/40 bg-amber-signal/10 text-amber-signal-foreground"
                            >
                              Pendiente
                            </Badge>
                          )}
                          {poi.description_truncated && (
                            <Badge variant="outline">DBF truncado</Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
