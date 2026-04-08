import { useState } from "react";
import { AlertCircle, Info, ShieldAlert, ListFilter } from "lucide-react";
import { format } from "date-fns";
import { useListLogs, getListLogsQueryKey, ListLogsLevel } from "@workspace/api-client-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Logs() {
  const [filterLevel, setFilterLevel] = useState<string>("all");

  // We map 'all' to undefined for the API call
  const queryLevel = filterLevel === "all" ? undefined : (filterLevel as ListLogsLevel);

  const { data: logs, isLoading } = useListLogs(
    { limit: 100, level: queryLevel },
    {
      query: {
        queryKey: getListLogsQueryKey({ limit: 100, level: queryLevel }),
        refetchInterval: 2000 // Fast polling for "live" feel
      }
    }
  );

  const getLevelStyles = (level: string) => {
    switch (level) {
      case 'error':
        return {
          icon: <ShieldAlert className="w-4 h-4 text-destructive shrink-0 mt-0.5" />,
          badge: "bg-destructive/10 text-destructive border-destructive/20",
          text: "text-destructive",
          row: "hover:bg-destructive/5"
        };
      case 'warn':
        return {
          icon: <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />,
          badge: "bg-amber-500/10 text-amber-500 border-amber-500/20",
          text: "text-amber-500",
          row: "hover:bg-amber-500/5"
        };
      case 'info':
      default:
        return {
          icon: <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />,
          badge: "bg-primary/10 text-primary border-primary/20",
          text: "text-primary",
          row: "hover:bg-muted/30"
        };
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Events</h1>
          <p className="text-muted-foreground mt-1">Live telemetry and operational log stream</p>
        </div>
        
        <div className="flex items-center gap-3 bg-card border rounded-md p-1">
          <ListFilter className="w-4 h-4 text-muted-foreground ml-2" />
          <ToggleGroup type="single" value={filterLevel} onValueChange={(v) => v && setFilterLevel(v)}>
            <ToggleGroupItem value="all" className="text-xs h-7 px-3">All Events</ToggleGroupItem>
            <ToggleGroupItem value="info" className="text-xs h-7 px-3 text-primary">Info</ToggleGroupItem>
            <ToggleGroupItem value="warn" className="text-xs h-7 px-3 text-amber-500">Warnings</ToggleGroupItem>
            <ToggleGroupItem value="error" className="text-xs h-7 px-3 text-destructive">Errors</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <Card className="flex-1 flex flex-col min-h-0 overflow-hidden border-sidebar-border bg-sidebar">
        <CardHeader className="border-b py-3 bg-muted/10 shrink-0">
          <CardTitle className="text-sm font-mono flex justify-between items-center text-muted-foreground">
            <span>STREAM // {filterLevel.toUpperCase()}</span>
            <span className="flex items-center gap-2 text-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              LIVE
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-hidden relative">
          {isLoading && (!logs || logs.length === 0) ? (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-mono text-sm">
              Initializing stream...
            </div>
          ) : !logs || logs.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-mono text-sm">
              No events found matching filter criteria.
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div className="divide-y divide-border/50">
                {logs.map((log) => {
                  const styles = getLevelStyles(log.level);
                  return (
                    <div key={log.id} className={`p-3 md:p-4 flex gap-4 transition-colors ${styles.row}`}>
                      <div className="w-24 shrink-0 text-xs text-muted-foreground font-mono text-right hidden md:block mt-0.5">
                        {format(new Date(log.timestamp), "HH:mm:ss.SSS")}
                      </div>
                      {styles.icon}
                      <div className="flex-1 min-w-0 space-y-1 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{log.source}</span>
                          <Badge variant="outline" className={`h-5 text-[10px] uppercase font-mono px-1.5 ${styles.badge}`}>
                            {log.level}
                          </Badge>
                          <span className="md:hidden text-xs text-muted-foreground font-mono ml-auto">
                            {format(new Date(log.timestamp), "HH:mm:ss")}
                          </span>
                        </div>
                        <div className="font-mono text-sm text-foreground/80 break-words whitespace-pre-wrap">
                          {log.message}
                        </div>
                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div className="mt-2 text-xs font-mono text-muted-foreground/70 bg-background/50 border rounded p-2">
                            {JSON.stringify(log.metadata, null, 2)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
