import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import {
  CheckCircle,
  XCircle,
  Loader2,
  Database,
  Play,
  ArrowRight,
  Layers,
  Network,
  BarChart3,
  Cpu
} from "lucide-react";

export default function Home() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [preprocessed, setPreprocessed] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    try {
      const data = await api.health();
      setBackendOnline(true);
      setPreprocessed(data.preprocessing_done || false);
    } catch {
      setBackendOnline(false);
    }
  };

  const handlePreprocess = async () => {
    setLoading(true);
    try {
      await api.preprocess();
      setPreprocessed(true);
      toast({
        title: "Success",
        description: "Data prepared successfully",
      });
    } catch {
      toast({
        title: "Error",
        description: "Backend not reachable",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Network,
      title: "Distributed Processing",
      desc: "Run training across multiple independent nodes",
    },
    {
      icon: Layers,
      title: "Flexible Algorithms",
      desc: "Switch between different aggregation strategies",
    },
    {
      icon: Cpu,
      title: "Multi-Model Support",
      desc: "Work with different model architectures",
    },
    {
      icon: BarChart3,
      title: "Performance Analytics",
      desc: "Track accuracy and evaluation metrics",
    },
  ];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            MetaFed : A Federated Learning Framework
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
           Federated Learning among federations using cyclic knowledge distillation and personalization.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Button
              size="lg"
              onClick={handlePreprocess}
              disabled={loading || preprocessed}
              className="min-w-[200px]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Preparing Data...
                </>
              ) : preprocessed ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Data Ready
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Prepare Data
                </>
              )}
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/evaluation")}
              disabled={!preprocessed}
            >
              <Play className="mr-2 h-4 w-4" />
              Start Training
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Status */}
        <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto mb-12">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              {backendOnline ? (
                <CheckCircle className="h-8 w-8 text-green-500" />
              ) : (
                <XCircle className="h-8 w-8 text-destructive" />
              )}
              <div>
                <p className="font-semibold">Backend</p>
                <p className="text-sm text-muted-foreground">
                  {backendOnline ? "Connected" : "Offline"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              {preprocessed ? (
                <CheckCircle className="h-8 w-8 text-green-500" />
              ) : (
                <XCircle className="h-8 w-8 text-yellow-500" />
              )}
              <div>
                <p className="font-semibold">Data Status</p>
                <p className="text-sm text-muted-foreground">
                  {preprocessed ? "Ready for training" : "Pending"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <Card key={i} className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Workflow */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>System Workflow</CardTitle>
            <CardDescription>
              End-to-end execution pipeline
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="flex-1 p-6 rounded-lg text-center border">
                <h4 className="font-semibold mb-2">Step 1</h4>
                <p className="text-sm">Data Preparation</p>
              </div>

              <ArrowRight className="h-8 w-8 hidden md:block" />
              <ArrowRight className="h-8 w-8 rotate-90 md:hidden" />

              <div className="flex-1 p-6 rounded-lg text-center border">
                <h4 className="font-semibold mb-2">Step 2</h4>
                <p className="text-sm">Model Training & Evaluation</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

