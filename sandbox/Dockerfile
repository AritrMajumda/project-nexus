FROM python:3.11-slim

# Install data science dependencies
RUN pip install --no-cache-dir \
    polars>=1.0.0 \
    pandas>=2.2.0 \
    scipy>=1.14.0 \
    numpy>=1.26.0 \
    scikit-learn>=1.5.0 \
    statsmodels>=0.14.0 \
    dowhy>=0.11 \
    econml>=0.15.0 \
    shap>=0.46.0 \
    networkx>=3.3

WORKDIR /sandbox

COPY executor.py .

# Run as non-root user
RUN useradd -m sandboxuser
USER sandboxuser

# No network access (enforced by Docker network config)
ENTRYPOINT ["python3", "executor.py"]
