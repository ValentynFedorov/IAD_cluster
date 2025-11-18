import numpy as np
import random


class CustomKMeans:
    def __init__(self, k: int, max_iters: int = 100, tol: float = 1e-4):
        self.k = k
        self.max_iters = max_iters
        self.tol = tol
        self.centroids = []
        self.history = []  # Для анімації кроків

    def fit(self, X):
        # 1. Ініціалізація центроїдів (випадкові точки з даних) [cite: 39]
        # Або можна передати кастомні центроїди згідно завдання [cite: 113]
        indices = np.random.choice(len(X), self.k, replace=False)
        self.centroids = X[indices]
        self.history.append(self.centroids.copy())

        for i in range(self.max_iters):
            # 2. Розподіл об'єктів по кластерах (найближчий центроїд) [cite: 47]
            labels = self._assign_clusters(X)

            # 3. Перерахунок центроїдів [cite: 48]
            new_centroids = np.array([
                X[labels == j].mean(axis=0) if np.sum(labels == j) > 0 else self.centroids[j]
                for j in range(self.k)
            ])

            self.history.append(new_centroids.copy())

            # 4. Перевірка на збіжність (чи змістилися центроїди) [cite: 49]
            if np.all(np.abs(new_centroids - self.centroids) < self.tol):
                break

            self.centroids = new_centroids

        return labels, self.centroids, i + 1

    def _assign_clusters(self, X):
        # Розрахунок Евклідової відстані [cite: 78]
        distances = np.sqrt(((X - self.centroids[:, np.newaxis]) ** 2).sum(axis=2))
        return np.argmin(distances, axis=0)


# Додатковий метод (наприклад, DBSCAN з sklearn) для порівняння
from sklearn.cluster import DBSCAN


def run_dbscan(X, eps=0.5, min_samples=5):
    model = DBSCAN(eps=eps, min_samples=min_samples)
    labels = model.fit_predict(X)
    return labels.tolist()