import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Box, Plus, Send, Info, CheckCircle2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  useListModels, 
  getListModelsQueryKey,
  useCreateModel,
  useDeployModel,
  useListDevices,
  getListDevicesQueryKey
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

const createSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  version: z.string().min(1, "Version is required"),
  type: z.enum(["classification", "detection", "regression", "nlp"]),
  complexity: z.enum(["simple", "moderate", "complex"]),
  description: z.string().optional()
});

type CreateFormValues = z.infer<typeof createSchema>;

export default function Models() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deployModelId, setDeployModelId] = useState<string | null>(null);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: models, isLoading: isLoadingModels } = useListModels({
    query: {
      queryKey: getListModelsQueryKey()
    }
  });

  const { data: devices } = useListDevices({
    query: {
      queryKey: getListDevicesQueryKey()
    }
  });

  const createModel = useCreateModel();
  const deployModel = useDeployModel();

  const form = useForm<CreateFormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      name: "",
      version: "1.0.0",
      type: "classification",
      complexity: "moderate",
      description: ""
    }
  });

  function onSubmitCreate(data: CreateFormValues) {
    createModel.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });
        setIsCreateOpen(false);
        form.reset();
        toast({
          title: "Model Created",
          description: `${data.name} v${data.version} has been registered.`,
        });
      },
      onError: () => {
        toast({
          title: "Creation Failed",
          description: "Could not register the model. Please try again.",
          variant: "destructive"
        });
      }
    });
  }

  function handleDeploy() {
    if (!deployModelId) return;
    
    deployModel.mutate({ 
      modelId: deployModelId,
      data: { deviceIds: selectedDevices } 
    }, {
      onSuccess: (result) => {
        queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListDevicesQueryKey() });
        setDeployModelId(null);
        setSelectedDevices([]);
        toast({
          title: "Deployment Initiated",
          description: `Model deployed to ${result.deployedTo.length} devices.`,
        });
      },
      onError: () => {
        toast({
          title: "Deployment Failed",
          description: "Could not deploy the model. Please try again.",
          variant: "destructive"
        });
      }
    });
  }

  const toggleDevice = (deviceId: string) => {
    setSelectedDevices(prev => 
      prev.includes(deviceId) 
        ? prev.filter(id => id !== deviceId)
        : [...prev, deviceId]
    );
  };

  const activeDevices = devices?.filter(d => d.status !== 'offline') || [];
  const selectedModel = models?.find(m => m.id === deployModelId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Model Registry</h1>
          <p className="text-muted-foreground mt-1">Manage AI models and edge deployments</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Register Model
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Model</DialogTitle>
              <DialogDescription>
                Add a new model to the registry for deployment.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmitCreate)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Model Name</FormLabel>
                        <FormControl>
                          <Input placeholder="yolo-v8-edge" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="version"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Version</FormLabel>
                        <FormControl>
                          <Input placeholder="1.0.0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Task Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="classification">Classification</SelectItem>
                            <SelectItem value="detection">Object Detection</SelectItem>
                            <SelectItem value="regression">Regression</SelectItem>
                            <SelectItem value="nlp">NLP / Text</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="complexity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Computational Complexity</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select complexity" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="simple">Simple (Low CPU/RAM)</SelectItem>
                            <SelectItem value="moderate">Moderate</SelectItem>
                            <SelectItem value="complex">Complex (High CPU/RAM)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Model purpose and notes" className="resize-none" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createModel.isPending}>
                    {createModel.isPending ? "Registering..." : "Register Model"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoadingModels ? (
            <div className="p-8 text-center text-muted-foreground">Loading registry...</div>
          ) : !models || models.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center">
              <Box className="w-12 h-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">Registry is empty</h3>
              <p className="text-muted-foreground mt-1 mb-4">Register your first model to begin deploying to edge nodes.</p>
              <Button variant="outline" onClick={() => setIsCreateOpen(true)}>Register Model</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Complexity</TableHead>
                  <TableHead>Deployed To</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {models.map((model) => (
                  <TableRow key={model.id}>
                    <TableCell>
                      <div className="font-medium text-primary">{model.name}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <span className="font-mono">v{model.version}</span>
                        {model.description && (
                          <>
                            <span className="mx-1">•</span>
                            <span className="truncate max-w-[200px] inline-block" title={model.description}>{model.description}</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[10px] tracking-wider">
                        {model.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${
                          model.complexity === 'simple' ? 'bg-emerald-500' :
                          model.complexity === 'moderate' ? 'bg-amber-500' : 'bg-destructive'
                        }`} />
                        <span className="text-sm capitalize">{model.complexity}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-mono">{model.deployedDevices?.length || 0} nodes</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {format(new Date(model.createdAt), "MMM d, yyyy")}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="secondary" onClick={() => setDeployModelId(model.id)}>
                        <Send className="w-3 h-3 mr-1.5" />
                        Deploy
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Deploy Dialog */}
      <Dialog open={!!deployModelId} onOpenChange={(open) => !open && setDeployModelId(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Deploy Model</DialogTitle>
            <DialogDescription>
              Select edge devices to deploy <span className="font-mono font-medium text-foreground">{selectedModel?.name} v{selectedModel?.version}</span> to.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="text-sm font-medium">Available Devices</h4>
              <div className="text-xs text-muted-foreground">
                {selectedDevices.length} selected
              </div>
            </div>

            {activeDevices.length === 0 ? (
              <div className="p-4 border border-dashed rounded-md text-center text-sm text-muted-foreground bg-muted/20">
                No online devices available for deployment.
              </div>
            ) : (
              <div className="border rounded-md divide-y overflow-y-auto max-h-[300px]">
                <div className="p-3 bg-muted/30 flex items-center gap-3">
                  <Checkbox 
                    id="select-all" 
                    checked={selectedDevices.length === activeDevices.length && activeDevices.length > 0}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedDevices(activeDevices.map(d => d.id));
                      } else {
                        setSelectedDevices([]);
                      }
                    }}
                  />
                  <label htmlFor="select-all" className="text-sm font-medium cursor-pointer flex-1">
                    Select All Online Nodes
                  </label>
                </div>
                {activeDevices.map(device => {
                  const hasModel = device.modelVersion === selectedModel?.version;
                  return (
                    <div key={device.id} className="p-3 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                      <Checkbox 
                        id={`device-${device.id}`}
                        checked={selectedDevices.includes(device.id)}
                        onCheckedChange={() => toggleDevice(device.id)}
                      />
                      <label htmlFor={`device-${device.id}`} className="text-sm flex-1 cursor-pointer flex items-center justify-between">
                        <div>
                          <div className="font-medium">{device.name}</div>
                          <div className="text-xs text-muted-foreground font-mono mt-0.5 uppercase">
                            {device.type} {device.location && `• ${device.location}`}
                          </div>
                        </div>
                        {hasModel && (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px]">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Up to date
                          </Badge>
                        )}
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground p-3 bg-blue-500/10 text-blue-400 rounded-md">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Deployment will instruct devices to download and load the model into memory. Devices may report a degraded status during the transition.</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeployModelId(null)}>Cancel</Button>
            <Button onClick={handleDeploy} disabled={selectedDevices.length === 0 || deployModel.isPending}>
              {deployModel.isPending ? "Deploying..." : "Execute Deployment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
