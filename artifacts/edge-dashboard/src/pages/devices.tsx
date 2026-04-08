import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { formatDistanceToNow } from "date-fns";
import { Server, Activity, Cpu, MapPin, Plus, MemoryStick } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListDevices, 
  getListDevicesQueryKey,
  useRegisterDevice
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  type: z.enum(["edge", "gateway"]),
  location: z.string().optional()
});

type RegisterFormValues = z.infer<typeof registerSchema>;

function UsageGauge({ value, label }: { value: number; label: string }) {
  const isHigh = value > 80;
  const isWarn = value > 60 && value <= 80;
  
  return (
    <div className="space-y-1.5 w-full max-w-[120px]">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground font-mono">{label}</span>
        <span className="font-mono">{value}%</span>
      </div>
      <Progress 
        value={value} 
        className="h-1.5 bg-muted" 
        indicatorClassName={
          isHigh ? "bg-destructive" : isWarn ? "bg-amber-500" : "bg-emerald-500"
        }
      />
    </div>
  );
}

export default function Devices() {
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: devices, isLoading } = useListDevices({
    query: {
      queryKey: getListDevicesQueryKey(),
      refetchInterval: 3000
    }
  });

  const registerDevice = useRegisterDevice();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      type: "edge",
      location: ""
    }
  });

  function onSubmit(data: RegisterFormValues) {
    registerDevice.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDevicesQueryKey() });
        setIsRegisterOpen(false);
        form.reset();
        toast({
          title: "Device Registered",
          description: `${data.name} has been added to the fleet.`,
        });
      },
      onError: () => {
        toast({
          title: "Registration Failed",
          description: "Could not register the device. Please try again.",
          variant: "destructive"
        });
      }
    });
  }

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'online': return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Online</Badge>;
      case 'degraded': return <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">Degraded</Badge>;
      case 'offline': return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">Offline</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fleet Devices</h1>
          <p className="text-muted-foreground mt-1">Manage and monitor edge nodes</p>
        </div>
        
        <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Register Device
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Device</DialogTitle>
              <DialogDescription>
                Provision a new edge node or gateway to join the fleet.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Device Name</FormLabel>
                      <FormControl>
                        <Input placeholder="node-001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Node Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a node type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="edge">Edge Node</SelectItem>
                          <SelectItem value="gateway">Gateway</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="us-east-1a" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsRegisterOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={registerDevice.isPending}>
                    {registerDevice.isPending ? "Registering..." : "Register Device"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading devices...</div>
          ) : !devices || devices.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center">
              <Server className="w-12 h-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No devices registered</h3>
              <p className="text-muted-foreground mt-1 mb-4">Add your first edge node to start processing inferences.</p>
              <Button variant="outline" onClick={() => setIsRegisterOpen(true)}>Register Device</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Telemetry</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Inferences</TableHead>
                  <TableHead>Last Seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devices.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell>
                      <div className="font-medium">{device.name}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        {device.type === 'gateway' ? <Server className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
                        <span className="uppercase">{device.type}</span>
                        {device.location && (
                          <>
                            <span className="mx-1">•</span>
                            <MapPin className="w-3 h-3" />
                            <span>{device.location}</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(device.status)}</TableCell>
                    <TableCell>
                      <div className="space-y-3">
                        <UsageGauge label="CPU" value={device.cpuUsage} />
                        <UsageGauge label="MEM" value={device.memoryUsage} />
                      </div>
                    </TableCell>
                    <TableCell>
                      {device.modelVersion ? (
                        <Badge variant="secondary" className="font-mono text-xs">{device.modelVersion}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-sm">{device.inferenceCount.toLocaleString()}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {formatDistanceToNow(new Date(device.lastHeartbeat), { addSuffix: true })}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-1">
                        {new Date(device.lastHeartbeat).toLocaleTimeString()}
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
  );
}
