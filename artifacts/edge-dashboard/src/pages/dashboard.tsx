import { useGetSystemSummary, getGetSystemSummaryQueryKey, useGetInferenceBreakdown, getGetInferenceBreakdownQueryKey } from "@workspace/api-client-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity, Cpu, Network, Zap, Server, ShieldAlert, CheckCircle2 } from "lucide-react";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetSystemSummary({
    query: {
      queryKey: getGetSystemSummaryQueryKey(),
      refetchInterval: 3000
    }
  });

  const { data: breakdown, isLoading: isLoadingBreakdown } = useGetInferenceBreakdown({
    query: {
      queryKey: getGetInferenceBreakdownQueryKey(),
      refetchInterval: 3000
    }
  });

  if (isLoadingSummary || isLoadingBreakdown || !summary || !breakdown) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse bg-muted/20">
              <CardHeader className="pb-2"><div className="h-4 w-24 bg-muted rounded"></div></CardHeader>
              <CardContent><div className="h-8 w-16 bg-muted rounded"></div></CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="h-80 animate-pulse bg-muted/20"></Card>
          <Card className="h-80 animate-pulse bg-muted/20"></Card>
        </div>
      </div>
    );
  }

  const systemStatusColor = summary.degradedDevices > 0 ? "text-amber-500" : summary.offlineDevices > 0 ? "text-destructive" : "text-emerald-500";
  const StatusIcon = summary.degradedDevices > 0 ? Activity : summary.offlineDevices > 0 ? ShieldAlert : CheckCircle2;

  const edgeRatio = summary.totalInferences ? Math.round((summary.edgeInferences / summary.totalInferences) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
          <p className="text-muted-foreground mt-1">Fleet health and inference throughput telemetry</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border bg-card text-sm font-mono">
          <StatusIcon className={`w-4 h-4 ${systemStatusColor}`} />
          <span className="text-muted-foreground uppercase tracking-wider text-xs">Fleet Status:</span>
          <span className={`font-semibold ${systemStatusColor}`}>
            {summary.degradedDevices > 0 ? "DEGRADED" : summary.offlineDevices > 0 ? "WARNING" : "HEALTHY"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Fleet</CardTitle>
            <Server className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.onlineDevices} <span className="text-base font-normal text-muted-foreground">/ {summary.totalDevices}</span></div>
            <div className="text-xs text-muted-foreground mt-1 flex gap-2">
              <span className="text-emerald-500">{summary.onlineDevices} online</span>
              {summary.offlineDevices > 0 && <span className="text-destructive">{summary.offlineDevices} offline</span>}
              {summary.degradedDevices > 0 && <span className="text-amber-500">{summary.degradedDevices} degraded</span>}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Latency</CardTitle>
            <Zap className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{Math.round(summary.avgLatencyMs)}<span className="text-base font-normal text-muted-foreground ml-1">ms</span></div>
            <p className="text-xs text-muted-foreground mt-1">
              Global inference latency
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Edge Offload</CardTitle>
            <Network className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{edgeRatio}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.edgeInferences} edge / {summary.cloudInferences} cloud
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Fleet Load</CardTitle>
            <Cpu className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{Math.round(summary.avgCpuUsage)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {Math.round(summary.avgMemoryUsage)}% avg memory utilization
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Inference Throughput</CardTitle>
            <CardDescription>Edge vs Cloud routing over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={breakdown.recentTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEdge" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCloud" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '6px' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend iconType="circle" />
                <Area type="monotone" dataKey="edge" name="Edge" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorEdge)" />
                <Area type="monotone" dataKey="cloud" name="Cloud" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorCloud)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Complexity Routing</CardTitle>
            <CardDescription>Inference destination by task complexity</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown.byComplexity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="complexity" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '6px' }}
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.2 }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="edge" name="Edge" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 4, 4]} />
                <Bar dataKey="cloud" name="Cloud" stackId="a" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
