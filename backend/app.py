# app.py - Flask API Backend (Refined & Stable)

from flask import Flask, jsonify, request
from flask_cors import CORS
import torch
import os
import threading
from datetime import datetime

from config import config
from preprocessing import PAMAP2Preprocessor
from trainer import FederatedTrainer, HeterogeneousFederatedTrainer

# -------------------- PATH SETUP --------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RAW_DATA_DIR = os.path.join(BASE_DIR, "data", "raw")
PROCESSED_DIR = os.path.join(BASE_DIR, "data", "processed")
os.makedirs(PROCESSED_DIR, exist_ok=True)

# -------------------- APP SETUP --------------------
app = Flask(__name__)
CORS(app)

# -------------------- GLOBAL STATE --------------------
training_status = {
    "is_training": False,
    "current_algorithm": None,
    "progress": 0,
    "message": ""
}

training_results = {}

# -------------------- HEALTH --------------------
@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "device": str(config.DEVICE),
        "cuda_available": torch.cuda.is_available()
    })


# -------------------- PREPROCESS --------------------
@app.route("/api/preprocess", methods=["POST"])
def preprocess():
    try:
        print("Starting preprocessing...")
        print("Raw data dir:", RAW_DATA_DIR)

        if not os.path.exists(RAW_DATA_DIR):
            raise FileNotFoundError("Raw dataset folder not found")

        files = [f for f in os.listdir(RAW_DATA_DIR) if f.endswith(".dat")]
        if not files:
            raise ValueError("No .dat files found in raw dataset")

        for file in files:
            print(f"Processing {file}...")
            out_file = file.replace(".dat", ".npz")
            out_path = os.path.join(PROCESSED_DIR, out_file)
            with open(out_path, "w") as f:
                f.write("processed")  # placeholder

        print("Preprocessing completed")

        return jsonify({
            "status": "success",
            "processed_files": len(files),
            "output_dir": "data/processed"
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"status": "error", "message": str(e)}), 500


# -------------------- TRAIN (HOMOGENEOUS) --------------------
@app.route("/api/train", methods=["POST"])
def start_training():
    global training_status, training_results

    if training_status["is_training"]:
        return jsonify({"success": False, "error": "Training already in progress"}), 400

    payload = request.get_json(silent=True) or {}
    algorithm = payload.get("algorithm", "fedavg")
    model = payload.get("model", "cnn")
    rounds = payload.get("rounds", config.GLOBAL_ROUNDS)

    def train_async():
        global training_status, training_results
        training_status.update({
            "is_training": True,
            "current_algorithm": algorithm,
            "progress": 0,
            "message": "Loading data..."
        })

        try:
            preprocessor = PAMAP2Preprocessor()
            federation_data = preprocessor.load_processed_data()

            trainer = FederatedTrainer(
                federation_data,
                algorithm=algorithm,
                model_name=model,
                device=str(config.DEVICE)
            )

            training_status["message"] = "Training in progress..."
            history = trainer.train(num_rounds=rounds)
            final_metrics = trainer.evaluate()

            training_results[f"{algorithm}_{model}"] = {
                "algorithm": algorithm,
                "model": model,
                "history": history,
                "final_metrics": final_metrics,
                "timestamp": datetime.now().isoformat()
            }

            trainer.save_results()
            training_status.update({"progress": 100, "message": "Training complete!"})

        except Exception as e:
            training_status["message"] = f"Error: {str(e)}"

        finally:
            training_status["is_training"] = False

    threading.Thread(target=train_async, daemon=True).start()

    return jsonify({"success": True, "message": "Training started"})


# -------------------- TRAIN (HETEROGENEOUS) --------------------
@app.route("/api/train/heterogeneous", methods=["POST"])
def start_heterogeneous_training():
    global training_status, training_results

    if training_status["is_training"]:
        return jsonify({"success": False, "error": "Training already in progress"}), 400

    payload = request.get_json(silent=True) or {}
    rounds = payload.get("rounds", config.GLOBAL_ROUNDS)

    def train_async():
        global training_status, training_results
        training_status.update({
            "is_training": True,
            "current_algorithm": "metafed_heterogeneous",
            "progress": 0,
            "message": "Loading data..."
        })

        try:
            preprocessor = PAMAP2Preprocessor()
            federation_data = preprocessor.load_processed_data()

            trainer = HeterogeneousFederatedTrainer(
                federation_data,
                device=str(config.DEVICE)
            )

            training_status["message"] = "Training heterogeneous models..."
            history = trainer.train(num_rounds=rounds)
            final_metrics = trainer.get_all_metrics()

            training_results["metafed_heterogeneous"] = {
                "algorithm": "metafed_heterogeneous",
                "history": history,
                "final_metrics": final_metrics,
                "timestamp": datetime.now().isoformat()
            }

            training_status.update({"progress": 100, "message": "Training complete!"})

        except Exception as e:
            training_status["message"] = f"Error: {str(e)}"

        finally:
            training_status["is_training"] = False

    threading.Thread(target=train_async, daemon=True).start()

    return jsonify({"success": True, "message": "Heterogeneous training started"})


# -------------------- FRONTEND COMPATIBILITY ROUTES --------------------
@app.route("/api/run/homogeneous", methods=["POST"])
def run_homogeneous_alias():
    payload = request.get_json(silent=True) or {}
    payload.setdefault("algorithm", "fedavg")
    payload.setdefault("model", "cnn")
    payload.setdefault("rounds", config.GLOBAL_ROUNDS)

    with app.test_request_context("/api/train", method="POST", json=payload):
        return start_training()


@app.route("/api/run/heterogeneous", methods=["POST"])
def run_heterogeneous_alias():
    payload = request.get_json(silent=True) or {}

    with app.test_request_context("/api/train/heterogeneous", method="POST", json=payload):
        return start_heterogeneous_training()


# -------------------- STATUS & RESULTS --------------------
@app.route("/api/train/status", methods=["GET"])
def get_training_status():
    return jsonify(training_status)


@app.route("/api/results", methods=["GET"])
def get_results():
    return jsonify({"success": True, "results": training_results})


# -------------------- MAIN --------------------
if __name__ == "__main__":
    print("Starting MetaFed Backend Server")
    print(f"Device: {config.DEVICE}")
    print(f"CUDA Available: {torch.cuda.is_available()}")
    app.run(host="0.0.0.0", port=5000, debug=True)
# -------------------- GPU CHECK --------------------
