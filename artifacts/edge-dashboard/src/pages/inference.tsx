import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Zap, Play, Terminal, ArrowRight, Network, Server, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  useListModels, 
  getListModelsQueryKey,
  useRunInference,
  useListDevices,
  getListDevicesQueryKey,
  useListInferenceHistory,
  getListInferenceHistoryQueryKey
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const inferenceSchema = z.object({
  deviceId: z.string().min(1, "Please select an entry device"),
  modelId: z.string().min(1, "Please select a model"),
  input: z.string().min(1, "Input data is required"),
  complexityHint: z.enum(["simple", "moderate", "complex"]).optional()
});

type InferenceFormValues = z.infer<typeof inferenceSchema>;

export default function Inference() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeResult, setActiveResult] = useState<any>(null);

  const { data: models } = useListModels({
    query: { queryKey: getListModelsQueryKey() }
  });

  const { data: devices } = useListDevices({
    query: { queryKey: getListDevicesQueryKey() }
  });

  const { data: history, isLoading: isLoadingHistory } = useListInferenceHistory(
    { limit: 20 },
    {
      query: {
        queryKey: getListInferenceHistoryQueryKey({ limit: 20 }),
        refetchInterval: 5000
      }
    }
  );

  const runInference = useRunInference();

  const form = useForm<InferenceFormValues>({
    resolver: zodResolver(inferenceSchema),
    defaultValues: {
      deviceId: "",
      modelId: "",
      input: "",
      complexityHint: "moderate"
    }
  });

  function onSubmit(data: InferenceFormValues) {
    setActiveResult(null);
    runInference.mutate({ data }, {
      onSuccess: (result) => {
        queryClient.invalidateQueries({ queryKey: getListInferenceHistoryQueryKey({ limit: 20 }) });
        setActiveResult({
          request: data,
          response: result
        });
        toast({
          title: "Inference Complete",
          description: `Task routed to ${result.routedTo} and completed in ${Math.round(result.latencyMs)}ms.`,
        });
      },
      onError: (err: any) => {
        toast({
          title: "Inference Failed",
          description: err?.message || "An error occurred during inference.",
          variant: "destructive"
        });
      }
    });
  }

  const getConfidenceColor = (conf: number) => {
    if (conf >= 0.9) return "text-emerald-500";
    if (conf >= 0.7) return "text-amber-500";
    return "text-destructive";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inference Sandbox</h1>
        <p className="text-muted-foreground mt-1">Submit test payloads and inspect edge/cloud routing decisions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Panel */}
        <Card className="col-span-1 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Submit Task</CardTitle>
            <CardDescription>Simulate payload arriving at an edge node.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="deviceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entry Node (Device)</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select origin device" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {devices?.filter(d => d.status === 'online').map(d => (
                            <SelectItem key={d.id} value={d.id}>
                              <div className="flex items-center">
                                <span className="font-mono text-xs mr-2 text-muted-foreground">[{d.type}]</span>
                                {d.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="modelId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Model</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select target model" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {models?.map(m => (
                            <SelectItem key={m.id} value={m.id}>
                              <div className="flex items-center">
                                <span className="font-mono text-xs mr-2 text-muted-foreground">v{m.version}</span>
                                {m.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="complexityHint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Complexity Hint (Overrides auto-detection)</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Hint" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="simple">Simple</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="complex">Complex</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="input"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payload</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="{... JSON or text payload ...}" 
                          className="font-mono text-xs h-32 bg-muted/30"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={runInference.isPending}>
                  {runInference.isPending ? (
                    "Processing..."
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2 fill-current" /> Execute Inference
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Results Panel */}
        <div className="col-span-1 lg:col-span-2 space-y-6 flex flex-col">
          {/* Live Result View */}
          <Card className="flex-shrink-0 border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Terminal className="w-5 h-5" /> 
                Execution Trace
              </CardTitle>
            </CardHeader>
            <CardContent>
              {runInference.isPending ? (
                <div className="h-32 flex flex-col items-center justify-center text-muted-foreground animate-pulse space-y-2">
                  <div className="flex items-center gap-2 font-mono text-sm">
                    <span className="text-primary">NODE</span>
                    <ArrowRight className="w-4 h-4" />
                    <span>ANALYZING ROUTING</span>
                  </div>
                  <div className="text-xs">Evaluating complexity and load limits...</div>
                </div>
              ) : activeResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-background border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center">
                        <Server className="w-6 h-6 text-muted-foreground mb-1" />
                        <span className="text-[10px] font-mono uppercase text-muted-foreground">Entry</span>
                      </div>
                      <ArrowRight className="w-5 h-5 text-muted-foreground" />
                      <div className="flex flex-col items-center">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full ${activeResult.response.routedTo === 'edge' ? 'bg-primary/20 text-primary border-primary border' : 'bg-chart-2/20 text-chart-2 border-chart-2 border'}`}>
                          {activeResult.response.routedTo === 'edge' ? <Cpu className="w-5 h-5" /> : <Network className="w-5 h-5" />}
                        </div>
                        <span className="text-[10px] font-mono uppercase font-bold mt-1 tracking-wider text-foreground">
                          {activeResult.response.routedTo}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-2xl font-bold tracking-tight">
                        {Math.round(activeResult.response.latencyMs)}<span className="text-sm font-normal text-muted-foreground ml-1">ms</span>
                      </div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Roundtrip Latency</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-background border rounded-lg space-y-1">
                      <div className="text-xs text-muted-foreground uppercase">Result Output</div>
                      <div className="font-mono text-sm truncate" title={activeResult.response.result}>
                        {activeResult.response.result}
                      </div>
                    </div>
                    <div className="p-3 bg-background border rounded-lg space-y-1">
                      <div className="text-xs text-muted-foreground uppercase">Confidence</div>
                      <div className={`font-mono text-lg font-bold ${getConfidenceColor(activeResult.response.confidence)}`}>
                        {(activeResult.response.confidence * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-xs border-l-2 border-primary/50 pl-3 py-1 text-muted-foreground font-mono">
                    Routing reason: Task matched '{activeResult.request.complexityHint}' complexity profile and device load was within acceptable thresholds for {activeResult.response.routedTo} execution.
                  </div>
                </div>
              ) : (
                <div className="h-32 flex items-center justify-center text-muted-foreground text-sm border border-dashed rounded-lg bg-background/50">
                  Submit a task to view execution trace.
                </div>
              )}
            </CardContent>
          </Card>

          {/* History */}
          <Card className="flex-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Recent Inferences
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingHistory ? (
                <div className="p-6 text-center text-sm text-muted-foreground">Loading history...</div>
              ) : !history || history.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">No recent inferences.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead>Latency</TableHead>
                      <TableHead className="text-right">Result</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(record.timestamp), "HH:mm:ss.SSS")}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{record.modelName}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">via {record.deviceName}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] uppercase ${record.routedTo === 'edge' ? 'border-primary text-primary' : 'border-chart-2 text-chart-2'}`}>
                            {record.routedTo}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {Math.round(record.latencyMs)}ms
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="font-mono text-xs truncate max-w-[120px] ml-auto inline-block" title={record.result}>
                            {record.result}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
