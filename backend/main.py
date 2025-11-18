from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import numpy as np
from clustering import CustomKMeans, run_dbscan
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Дозвіл запитів з React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Point(BaseModel):
    x: float
    y: float


class ClusterRequest(BaseModel):
    points: List[Point]
    k: int = 3
    method: str = "custom_kmeans"  # або 'dbscan'
    # Параметри для лабораторної (зсув центроїдів)
    init_shift: float = 0.0


@app.post("/generate-data")
def generate_data(n_samples: int = 300):
    """
    Генерація даних згідно з Лаб 4:
    3 множини, центри утворюють трикутник.
    """
    centers = [[0, 0], [4, 8], [8, 0]]  # Приклад трикутника
    X = []
    for c in centers:
        # Нормальний розподіл навколо центрів
        cluster_data = np.random.randn(n_samples // 3, 2) + c
        X.extend(cluster_data)

    return [{"x": float(p[0]), "y": float(p[1])} for p in X]


@app.post("/cluster")
def cluster_data(req: ClusterRequest):
    X = np.array([[p.x, p.y] for p in req.points])

    if req.method == "custom_kmeans":
        model = CustomKMeans(k=req.k)
        labels, centroids, steps = model.fit(X)

        result_points = []
        for i, point in enumerate(req.points):
            result_points.append({
                "x": point.x,
                "y": point.y,
                "cluster": int(labels[i])
            })

        return {
            "points": result_points,
            "centroids": [{"x": float(c[0]), "y": float(c[1])} for c in centroids],
            "steps": steps,
            "history": [[{"x": float(c[0]), "y": float(c[1])} for c in step] for step in model.history]
        }

    elif req.method == "dbscan":
        labels = run_dbscan(X)
        result_points = [{"x": p.x, "y": p.y, "cluster": l} for p, l in zip(req.points, labels)]
        return {"points": result_points, "steps": 0, "centroids": []}