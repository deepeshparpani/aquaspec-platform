from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from scipy.signal import savgol_filter
import os

app = FastAPI(title="AquaSpec Analytics API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/spectrum/latest")
def get_latest_spectrum():
    file_path = "data/sample_absorbance.csv" # Your renamed file!
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Data file not found.")

    # 1. Load your real data
    df = pd.read_csv(file_path)
    
    # 2. Extract Wavelength and Absorbance from your specific columns
    x = df['Wavelength'].values
    y_raw = df['Absorbance'].values
    
    # 3. Apply a Savitzky-Golay filter to smooth the 1,928 points
    # Using window_length=31 because you have a dense dataset
    y_smoothed = savgol_filter(y_raw, window_length=31, polyorder=3)
    
    # 4. Return to React
    return {
        "metadata": {
            "source": "Optical Sensor Alpha",
            "status": "Processed",
            "data_points": len(x)
        },
        "spectrum": [
            {
                "wavelength": float(x_val), 
                "raw_absorbance": float(y_val),
                "smoothed_absorbance": float(y_smooth_val)
            }
            for x_val, y_val, y_smooth_val in zip(x, y_raw, y_smoothed)
        ]
    }