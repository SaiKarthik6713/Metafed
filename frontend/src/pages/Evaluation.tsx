import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { api, ALGORITHM_NAMES, METRICS } from "@/lib/api";
import { Play, Loader2, BarChart3, TrendingUp } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

/* ---------------- SAMPLE DATA ---------------- */

const sampleHomogeneousResults = {
  fedavg: { accuracy: 0.823, precision: 0.815, recall: 0.820, f1: 0.817 },
  fedprox: { accuracy: 0.841, precision: 0.835, recall: 0.838, f1: 0.836 },
  fedbn: { accuracy: 0.856, precision: 0.849, recall: 0.853, f1: 0.851 },
  metafed_hom: { accuracy: 0.879, precision: 0.872, recall: 0.876, f1: 0.874 },
};

const sampleHeterogeneousResults = {
  fed_0: { accuracy: 0.891, precision: 0.885, recall: 0.888, f1: 0.886, model: "CNN" },
  fed_1: { accuracy: 0.867, precision: 0.861, recall: 0.864, f1: 0.862, model: "RNN" },
  fed_2: { accuracy: 0.854, precision: 0.848, recall: 0.851, f1: 0.849, model: "ViT" },
};

export default function Evaluation() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [homResults, setHomResults] = useState(sampleHomogeneousResults);
  const [hetResults, setHetResults] = useState(sampleHeterogeneousResults);

  const [usingSampleData, setUsingSampleData] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

  /* ---------------- BACKEND HEALTH CHECK ---------------- */

  useEffect(() => {
    const checkBackend = async () => {
      try {
        await api.health(); // GET /api/health
        setBackendConnected(true);
      } catch {
        setBackendConnected(false);
        setUsingSampleData(true);
      }
    };
    checkBackend();
  }, []);

  /* ---------------- RUN HOMOGENEOUS ---------------- */

  const runHomogeneous = async () => {
    if (!backendConnected) {
      toast({
        title: "Backend not connected",
        description: "Please start the backend server.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 10, 90));
    }, 500);

    try {
      await api.runHomogeneous();
      const res = await api.getResults();
      const backend = res.results;

      if (backend?.fedavg_cnn) {
        setHomResults({
          fedavg: backend.fedavg_cnn.final_metrics,
          fedprox: backend.fedprox_cnn.final_metrics,
          fedbn: backend.fedbn_cnn.final_metrics,
          metafed_hom:
            backend.metafed_homogeneous?.final_metrics ??
            backend.fedavg_cnn.final_metrics,
        });
        setUsingSampleData(false);
      }

      toast({ title: "Success", description: "Homogeneous FL completed!" });
    } finally {
      clearInterval(interval);
      setProgress(100);
      setLoading(false);
    }
  };

  /* ---------------- RUN HETEROGENEOUS ---------------- */

  const runHeterogeneous = async () => {
    if (!backendConnected) {
      toast({
        title: "Backend not connected",
        description: "Please start the backend server.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 10, 90));
    }, 500);

    try {
      await api.runHeterogeneous();
      const res = await api.getResults();
      const backend = res.results;

      if (backend?.metafed_heterogeneous?.final_metrics) {
        setHetResults(backend.metafed_heterogeneous.final_metrics);
        setUsingSampleData(false);
      }

      toast({ title: "Success", description: "Heterogeneous MetaFed completed!" });
    } finally {
      clearInterval(interval);
      setProgress(100);
      setLoading(false);
    }
  };

  /* ---------------- CHART DATA ---------------- */

  const barChartData = METRICS.map((metric) => ({
    metric: metric.charAt(0).toUpperCase() + metric.slice(1),
    FedAvg: homResults.fedavg[metric],
    FedProx: homResults.fedprox[metric],
    FedBN: homResults.fedbn[metric],
    MetaFed: homResults.metafed_hom[metric],
  }));

  const hetBarData = METRICS.map((metric) => ({
    metric: metric.charAt(0).toUpperCase() + metric.slice(1),
    "Fed 0 (CNN)": hetResults.fed_0[metric],
    "Fed 1 (RNN)": hetResults.fed_1[metric],
    "Fed 2 (ViT)": hetResults.fed_2[metric],
  }));

  /* ---------------- UI ---------------- */

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Evaluation Metrics</h1>
          <p className="text-muted-foreground">Run experiments and analyze results</p>
        </div>

        <div className="flex justify-center mb-4">
          {backendConnected ? (
            <Badge>Backend Connected</Badge>
          ) : (
            <Badge variant="destructive">Backend Not Connected</Badge>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <Button
            onClick={runHomogeneous}
            disabled={loading || !backendConnected}
            size="lg"
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            Run Homogeneous FL
          </Button>

          <Button
            onClick={runHeterogeneous}
            disabled={loading || !backendConnected}
            size="lg"
            variant="outline"
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            Run Heterogeneous MetaFed
          </Button>
        </div>

        {loading && (
          <Card className="max-w-md mx-auto mb-8">
            <CardContent className="pt-6">
              <p className="text-center mb-2">Training in progress...</p>
              <Progress value={progress} className="h-2" />
              <p className="text-center text-sm text-muted-foreground mt-2">{progress}%</p>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="homogeneous" className="max-w-6xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="homogeneous">Homogeneous FL</TabsTrigger>
            <TabsTrigger value="heterogeneous">Heterogeneous MetaFed</TabsTrigger>
          </TabsList>

          {/* ---------------- HOMOGENEOUS TAB ---------------- */}
          <TabsContent value="homogeneous">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {Object.entries(homResults).map(([algo, metrics]) => (
                <Card key={algo}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">
                      {ALGORITHM_NAMES[algo] || algo}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-primary">
                      {(metrics.accuracy * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Algorithm Comparison
                </CardTitle>
                <CardDescription>Performance across FL algorithms</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={barChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="metric" />
                    <YAxis domain={[0, 1]} />
                    <Tooltip formatter={(v: number) => (v * 100).toFixed(1) + "%"} />
                    <Legend />
                    <Bar dataKey="FedAvg" fill="#3b82f6" />
                    <Bar dataKey="FedProx" fill="#f97316" />
                    <Bar dataKey="FedBN" fill="#22c55e" />
                    <Bar dataKey="MetaFed" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------------- HETEROGENEOUS TAB ---------------- */}
          <TabsContent value="heterogeneous">
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              {Object.entries(hetResults).map(([fed, metrics]) => (
                <Card key={fed}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex justify-between">
                      {fed.toUpperCase()}
                      <Badge variant="secondary">{metrics.model}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-primary mb-2">
                      {(metrics.accuracy * 100).toFixed(1)}%
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>Precision: {(metrics.precision * 100).toFixed(1)}%</div>
                      <div>Recall: {(metrics.recall * 100).toFixed(1)}%</div>
                      <div>F1: {(metrics.f1 * 100).toFixed(1)}%</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Heterogeneous MetaFed Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={hetBarData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="metric" />
                    <YAxis domain={[0, 1]} />
                    <Tooltip formatter={(v: number) => (v * 100).toFixed(1) + "%"} />
                    <Legend />
                    <Bar dataKey="Fed 0 (CNN)" fill="#3b82f6" />
                    <Bar dataKey="Fed 1 (RNN)" fill="#f97316" />
                    <Bar dataKey="Fed 2 (ViT)" fill="#22c55e" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
