import { Alert, AlertDescription, AlertTitle } from "@usalyt/ui/alert";
import { Badge } from "@usalyt/ui/badge";
import { Button } from "@usalyt/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@usalyt/ui/card";
import { CopyButton } from "@usalyt/ui/copy-button";
import { Label } from "@usalyt/ui/label";
import { ScrollArea } from "@usalyt/ui/scroll-area";
import { Separator } from "@usalyt/ui/separator";
import { toast } from "@usalyt/ui/sonner";
import { Spinner } from "@usalyt/ui/spinner";
import { Switch } from "@usalyt/ui/switch";
import { Textarea } from "@usalyt/ui/textarea";
import {
  Accessibility,
  Check,
  CloudRain,
  ImagePlus,
  MapPin,
  Play,
  Send,
  ShieldAlert,
  Square,
  X,
  AlertTriangle,
} from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { RichText } from "@/components/RichText";
import { QUICK_PROMPT_CHIPS, VISITOR_PROMPTS, type QuickPromptChip } from "@/data/presets";
import { getPoiTypeLabel } from "@/lib/format";
import {
  type ChatDraft,
  routePreferences,
  responseStatus,
  shouldFollowLatest,
} from "@/lib/routePreferences";
import { useSessionStore } from "@/store/useSessionStore";

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ChatPanel({ draftState }: { draftState: ChatDraft }) {
  const messages = useSessionStore((s) => s.messages);
  const itinerary = useSessionStore((s) => s.itinerary);
  const setMobilePane = useSessionStore((s) => s.setMobilePane);
  const isStreaming = useSessionStore((s) => s.isStreaming);
  const wheelchairMode = useSessionStore((s) => s.wheelchairMode);
  const rainMode = useSessionStore((s) => s.rainMode);
  const pendingDisambiguation = useSessionStore((s) => s.pendingDisambiguation);
  const health = useSessionStore((s) => s.health);
  const healthStatus = useSessionStore((s) => s.healthStatus);
  const isComparing = useSessionStore((s) => s.isComparing);

  const sendMessage = useSessionStore((s) => s.sendMessage);
  const abortStream = useSessionStore((s) => s.abortStream);
  const setWheelchairMode = useSessionStore((s) => s.setWheelchairMode);
  const setRainMode = useSessionStore((s) => s.setRainMode);
  const runComparePreset = useSessionStore((s) => s.runComparePreset);
  const openPoiDrawer = useSessionStore((s) => s.openPoiDrawer);

  const {
    text: draft,
    file: attachedFile,
    previewUrl,
  } = useSyncExternalStore(draftState.subscribe, draftState.getSnapshot, draftState.getSnapshot);
  const feedback = routePreferences(itinerary, wheelchairMode, rainMode);
  const [following, setFollowing] = useState(draftState.reading.following);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  // The UI kit's first child is its native scroll viewport.
  const viewport = useCallback(
    () => scrollRootRef.current?.firstElementChild as HTMLElement | null,
    []
  );

  useLayoutEffect(() => {
    const element = viewport();
    if (element)
      element.scrollTop = draftState.reading.following
        ? element.scrollHeight
        : draftState.reading.top;
  }, [draftState, viewport]);

  useEffect(() => {
    const element = viewport();
    if (
      element &&
      draftState.reading.following &&
      (messages.length > 0 || pendingDisambiguation.length > 0)
    ) {
      // Streaming uses immediate scrolling: avoids queued animations and respects reduced motion.
      element.scrollTo({ top: element.scrollHeight, behavior: "instant" });
    }
  }, [messages, pendingDisambiguation, draftState, viewport]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
      toast.error("Formato de imagen no soportado. Selecciona un archivo PNG, JPEG o WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("La imagen supera el límite máximo permitido de 5 MB.");
      return;
    }

    draftState.attach(file);
  };

  const handleSubmit = () => {
    if (isStreaming) return;
    if (!draft.trim() && !attachedFile) return;

    draftState.rememberReading(draftState.reading.top, true);
    setFollowing(true);
    void sendMessage(draftState.take());
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleVisitorPrompt = (prompt: QuickPromptChip) => {
    if (isStreaming) return;
    const current = draftState.getSnapshot().text;
    draftState.setText(current.trim() ? `${current}\n\n${prompt.prompt}` : prompt.prompt);
    composerRef.current?.focus();
  };

  const handleQuickChip = (chip: QuickPromptChip) => {
    if (isStreaming) return;
    void sendMessage({
      message: chip.prompt,
      overrideWheelchair: chip.wheelchair,
      overrideRain: chip.rain,
    });
  };

  const handleDisambiguationSelect = (poiId: string, name: string) => {
    if (isStreaming) return;
    void sendMessage({
      message: `Me refiero a ${name} (${poiId}). Por favor tómalo en cuenta.`,
    });
  };

  const showNoKeyHint = healthStatus === "online" && health && !health.llm_ready;

  return (
    <section
      aria-label="Asistente conversacional"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-foreground">Guía patrimonial</span>
          <span className="text-xs text-muted-foreground">Lugares e ideas para tu visita</span>
        </div>
        {(wheelchairMode || rainMode) && (
          <div className="flex items-center gap-1">
            {wheelchairMode && <Badge variant="cobalt">Accesible</Badge>}
            {rainMode && <Badge variant="signal-teal">Bajo techo</Badge>}
          </div>
        )}
      </div>

      {itinerary && (
        <div className="shrink-0 border-b border-border px-4 py-2 lg:hidden">
          <Button type="button" variant="outline" onClick={() => setMobilePane("map")}>
            Ver mi itinerario
          </Button>
        </div>
      )}
      {feedback.mismatch && (
        <Alert variant="warning" className="shrink-0 rounded-none">
          <AlertTitle>{feedback.title}</AlertTitle>
          <AlertDescription>
            Las preferencias actuales no coinciden con la ruta mostrada. No se ha recalculado.
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isStreaming || isComparing}
              onClick={() => {
                if (feedback.request) void sendMessage({ message: feedback.request });
              }}
              className="mt-2 h-auto whitespace-normal text-left"
            >
              Solicitar recálculo de la ruta mostrada en el chat
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <ScrollArea
        ref={scrollRootRef}
        className="min-h-0 flex-1"
        onScrollCapture={(event) => {
          const element = event.target as HTMLElement;
          const follow = shouldFollowLatest(
            element.scrollTop,
            element.clientHeight,
            element.scrollHeight
          );
          draftState.rememberReading(element.scrollTop, follow);
          setFollowing(follow);
        }}
      >
        <div className="flex flex-col gap-4 px-4 py-4">
          {messages.length === 0 ? (
            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Planifica tu recorrido por el Centro Histórico
                </h2>
                <p className="max-w-[52ch] text-[13.5px] leading-relaxed text-muted-foreground">
                  Cuéntanos qué quieres visitar, de cuánto tiempo dispones y desde dónde sales.
                  Puedes empezar con una idea y editarla antes de enviar.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {VISITOR_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt.id}
                      type="button"
                      variant={prompt.id === "plan-template" ? "default" : "outline"}
                      size="sm"
                      disabled={isStreaming}
                      onClick={() => handleVisitorPrompt(prompt)}
                      className="h-auto whitespace-normal py-1.5 text-left text-xs"
                    >
                      {prompt.label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Las ideas se añaden a tu borrador sin enviarlo ni borrar lo que ya escribiste.
                </p>
              </div>

              {showNoKeyHint && (
                <Alert variant="warning">
                  <AlertTitle>El chat no está disponible por ahora</AlertTitle>
                  <AlertDescription className="mt-1 space-y-2">
                    <p>
                      El servidor responde, pero el asistente no está configurado. Puedes intentar
                      cargar una ruta demo predefinida; no será un recorrido personalizado y
                      requiere conexión con el servidor.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void runComparePreset("wednesday-classic")}
                      disabled={isComparing || isStreaming}
                      className="h-auto gap-1.5 whitespace-normal text-left"
                    >
                      <Play className="h-3.5 w-3.5 shrink-0" />
                      Probar ruta demo
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              <details className="rounded-md border border-border p-3 text-xs">
                <summary className="cursor-pointer font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Demo: consultas de prueba y escenarios de control
                </summary>
                <p className="mt-3 text-muted-foreground">
                  Estas pruebas envían una consulta al seleccionarlas. Algunas cambian las
                  preferencias de accesibilidad o lluvia; no usan tu borrador.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_PROMPT_CHIPS.map((chip) => (
                    <Button
                      key={chip.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isStreaming}
                      onClick={() => handleQuickChip(chip)}
                      className="h-auto whitespace-normal py-1.5 text-left text-xs"
                    >
                      {chip.label}
                    </Button>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <article
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-2 px-0.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {isUser ? "Visitante" : "Guía patrimonial"}
                    </span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                    {msg.guardrail && (
                      <Badge variant="outline" className="gap-1">
                        <ShieldAlert className="h-3 w-3 text-amber-signal" />
                        Protección activa
                      </Badge>
                    )}
                    {!isUser && !msg.isStreaming && msg.content && (
                      <CopyButton
                        value={msg.content}
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5"
                        aria-label="Copiar respuesta"
                      />
                    )}
                  </div>

                  {!isUser && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.toolsUsed.map((t) => (
                        <Badge
                          key={t.tool}
                          variant={t.status === "running" ? "secondary" : "outline"}
                          className="gap-1.5 py-0.5 font-normal"
                        >
                          {t.status === "running" ? (
                            <Spinner size="sm" variant="primary" className="h-3 w-3" />
                          ) : t.status === "error" ? (
                            <AlertTriangle className="h-3 w-3 text-amber-signal" />
                          ) : (
                            <Check className="h-3 w-3 text-pulse-green" />
                          )}
                          <span>
                            {t.label}
                            {t.status === "error" ? " · No se pudo completar" : ""}
                          </span>
                        </Badge>
                      ))}
                    </div>
                  )}

                  {isUser ? (
                    <div className="max-w-[92%] rounded-lg bg-primary px-3.5 py-2.5 text-primary-foreground shadow-sm">
                      {msg.imagePreviewUrl && (
                        <div className="mb-2 overflow-hidden rounded-md border border-primary-foreground/20">
                          <img
                            src={msg.imagePreviewUrl}
                            alt={msg.imageName ?? "Imagen adjunta"}
                            className="max-h-40 w-auto object-cover"
                          />
                          {msg.imageName && (
                            <div className="bg-black/25 px-2 py-0.5 text-[11px] text-primary-foreground">
                              {msg.imageName}
                            </div>
                          )}
                        </div>
                      )}
                      <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  ) : msg.errorCode ? (
                    <Alert variant="warning" className="max-w-[96%]">
                      <AlertDescription className="space-y-2.5">
                        {msg.content && <RichText text={msg.content} />}
                        {msg.errorCode === "missing_api_key" && (
                          <>
                            <Separator />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void runComparePreset("wednesday-classic")}
                              disabled={isComparing || isStreaming || healthStatus !== "online"}
                              className="h-auto gap-1.5 whitespace-normal text-left"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Probar ruta demo
                            </Button>
                            <p className="text-xs">
                              Ruta predefinida, no personalizada. No necesita el asistente, pero sí
                              conexión con el servidor.
                            </p>
                          </>
                        )}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Card className="w-full max-w-[96%]">
                      <CardContent className="px-3.5 py-2.5">
                        {msg.content ? (
                          <RichText text={msg.content} />
                        ) : msg.isStreaming ? (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Spinner size="sm" variant="primary" />
                            <span>Elaborando respuesta...</span>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  )}
                </article>
              );
            })
          )}

          {pendingDisambiguation.length > 0 && !isStreaming && (
            <Card variant="subtle">
              <CardHeader className="p-3 pb-2">
                <CardTitle className="text-xs font-semibold text-foreground">
                  Selecciona el lugar exacto al que te refieres
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 p-3 pt-0">
                {pendingDisambiguation.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-card p-1.5"
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisambiguationSelect(opt.id, opt.nombre)}
                      className="h-auto min-w-0 flex-1 flex-col items-start justify-start gap-0.5 px-2 py-1 text-left"
                    >
                      <span className="flex w-full items-center gap-1.5 text-xs font-medium text-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate">{opt.nombre}</span>
                      </span>
                      <span className="truncate pl-5 text-[11px] font-normal text-muted-foreground">
                        {opt.id} · {getPoiTypeLabel(opt.poi_type)}
                        {opt.similitud ? ` · afinidad ${opt.similitud.toFixed(2)}` : ""}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void openPoiDrawer(opt.id)}
                      className="h-7 shrink-0 px-2 text-[11.5px]"
                    >
                      Ficha
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t border-border bg-card p-3">
        {!following && messages.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mb-2"
            onClick={() => {
              const element = viewport();
              draftState.rememberReading(element?.scrollHeight ?? 0, true);
              setFollowing(true);
              element?.scrollTo({ top: element.scrollHeight, behavior: "instant" });
            }}
          >
            Ir a la última respuesta
          </Button>
        )}
        <output
          aria-live="polite"
          aria-atomic="true"
          className="mb-2 block text-xs text-muted-foreground"
        >
          {responseStatus(isStreaming, messages.at(-1))}
        </output>
        {previewUrl && attachedFile && (
          <Card variant="subtle" className="mb-2">
            <CardContent className="flex items-center gap-2.5 p-2">
              <img
                src={previewUrl}
                alt={attachedFile.name}
                className="h-12 w-12 rounded object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{attachedFile.name}</p>
                <p className="tabular-nums text-[11px] text-muted-foreground">
                  {(attachedFile.size / 1024).toFixed(0)} KB · lista para análisis visual
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Quitar imagen adjunta"
                onClick={() => draftState.clearAttachment()}
                className="h-7 w-7 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        )}

        <p className="mb-1 text-xs text-muted-foreground">
          Preferencias para la próxima solicitud (no cambian la ruta calculada)
        </p>
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="inline-flex items-center gap-2">
            <Switch
              id="switch-wheelchair"
              checked={wheelchairMode}
              onCheckedChange={(checked) => setWheelchairMode(checked)}
              aria-label="Activar modo silla de ruedas"
            />
            <Label
              htmlFor="switch-wheelchair"
              className="inline-flex cursor-pointer items-center gap-1 text-xs"
            >
              <Accessibility className="h-3.5 w-3.5 text-cobalt" />
              Silla de ruedas
            </Label>
          </div>

          <div className="inline-flex items-center gap-2">
            <Switch
              id="switch-rain"
              checked={rainMode}
              onCheckedChange={(checked) => setRainMode(checked)}
              aria-label="Activar modo lluvia"
            />
            <Label
              htmlFor="switch-rain"
              className="inline-flex cursor-pointer items-center gap-1 text-xs"
            >
              <CloudRain className="h-3.5 w-3.5 text-signal-teal" />
              Lluvia
            </Label>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Adjuntar fotografía de placa patrimonial"
          />

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={isStreaming}
            onClick={() => fileInputRef.current?.click()}
            title="Adjuntar foto de placa (PNG, JPEG o WebP, máx. 5 MB)"
            aria-label="Adjuntar fotografía de placa"
            className="h-10 w-10 shrink-0"
          >
            <ImagePlus className="h-4 w-4" />
          </Button>

          <Textarea
            ref={composerRef}
            value={draft}
            onChange={(e) => draftState.setText(e.target.value)}
            onKeyDown={handleKeyDown}
            resize="none"
            rows={2}
            placeholder="Escribe tu consulta o pide un itinerario por Quito..."
            className="min-h-[42px] max-h-28 flex-1 text-[13.5px]"
            aria-label="Mensaje para el guía patrimonial"
          />

          {isStreaming ? (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              onClick={abortStream}
              aria-label="Detener respuesta"
              className="h-10 w-10 shrink-0"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              disabled={!draft.trim() && !attachedFile}
              onClick={handleSubmit}
              aria-label="Enviar mensaje"
              className="h-10 w-10 shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
