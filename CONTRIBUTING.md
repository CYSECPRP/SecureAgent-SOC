# Contributing to SecureAgent-SOC

Thank you for helping. SecureAgent-SOC is a four-person university research project, so the process is kept light.

## Set up

The quickest way is [GitHub Codespaces](https://codespaces.new/CYSECPRP/SecureAgent-SOC?quickstart=1): it installs everything and starts the services for you.

On your own computer you need Python 3.12, Node.js 22, Docker with Compose v2 and [Git LFS](https://git-lfs.com). The `Makefile` targets assume Linux, macOS or WSL (on Windows, the `Justfile` has the same recipes).

```bash
git lfs install
git clone https://github.com/CYSECPRP/SecureAgent-SOC.git
cd SecureAgent-SOC
cp .env.example .env
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt -r redteam_lab/requirements.txt
(cd frontend && npm ci)
```

Do not need the datasets? Clone with `GIT_LFS_SKIP_SMUDGE=1` to skip about 535 MB of downloads (see [`data/README.md`](data/README.md)).

## Run the tests

The tests talk to real PostgreSQL, Redis and OPA services, and they expect the database tables to exist. Use `LLM_PROVIDER=mock` in `.env` unless Ollama is running.

```bash
make up    # start PostgreSQL, Redis, Qdrant and OPA in Docker
make dev   # start the API once: it creates the tables on start-up (stop it with Ctrl+C)
make test  # run the backend test suite
make ui    # run the website and dashboard on http://localhost:5173
```

The same tests, the website build and the production stack run on every push and pull request in [GitHub Actions](.github/workflows/ci.yml).

## Make a change

1. Create a branch from `main`, for example `feature/n1-graph-check`, `fix/ingest-dedup` or `docs/quick-start`.
2. Keep each commit small, with a short subject in the imperative mood (`Add N1 graph check`).
3. Add or update tests in `backend/tests/` for every change in `backend/src/`. A new OPA rule needs a case in `backend/tests/test_opa.py`.
4. Open a pull request into `main`, fill in the template and ask a teammate to review it.
5. Merge when the review is done and CI is green.

## Code style

- Python follows [PEP 8](https://peps.python.org/pep-0008/), with type hints on new functions.
- Keep FastAPI routes thin and put the logic in modules under `backend/src/`.
- New routers are included in `backend/src/api/v1/pipeline.py` with `dependencies=protected` (API key) unless they must stay public like `/api/v1/health`.
- The website calls the API through `frontend/src/api/client.ts`. When an endpoint the website uses changes, run `make demo-data` against a running backend so the demo mode stays in step.
- Never commit secrets. `.env` is ignored by Git; put safe defaults in `.env.example` (the settings test checks both files list the same keys).

## Packages and database changes

- Add packages to `requirements.txt`, then rebuild the lock file that Docker and CI install from (same for `redteam_lab/`):

  ```bash
  uv pip compile backend/requirements.txt --universal --python-version 3.12 --generate-hashes -o backend/requirements.lock
  ```

- After changing `backend/src/schemas/orm_tables.py`, add a migration with `make up` running, review the generated file and commit it:

  ```bash
  cd backend && ../.venv/bin/alembic revision --autogenerate -m "describe the change"
  ```

## Data

- Datasets live in Git LFS under `data/raw/`, `data/processed/` and `data/splits/`. Keep large files inside these folders.
- Only add data whose licence allows redistribution. For a new source, add it to `data/scripts/download_datasets.py`, put its licence text in `data/LICENSES/` and add a row to the table in [`data/README.md`](data/README.md).

## Security issues

Please do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md) instead.
