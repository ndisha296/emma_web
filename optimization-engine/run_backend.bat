@echo off
setlocal
echo ========================================================
echo Starting EMMA Google OR-Tools Optimization Engine...
echo ========================================================

REM Search for python.exe
set "PYTHON_EXE=python"
if exist "%LOCALAPPDATA%\Python\pythoncore-3.14-64\python.exe" (
    set "PYTHON_EXE=%LOCALAPPDATA%\Python\pythoncore-3.14-64\python.exe"
    set "PATH=%LOCALAPPDATA%\Python\pythoncore-3.14-64;%LOCALAPPDATA%\Python\pythoncore-3.14-64\Scripts;%PATH%"
) else if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" (
    set "PYTHON_EXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
    set "PATH=%LOCALAPPDATA%\Programs\Python\Python311;%LOCALAPPDATA%\Programs\Python\Python311\Scripts;%PATH%"
)

echo Using Python from: %PYTHON_EXE%
"%PYTHON_EXE%" --version

echo Running test_ortools.py verification...
"%PYTHON_EXE%" test_ortools.py

echo Starting FastAPI Backend on http://localhost:8000 ...
"%PYTHON_EXE%" -m uvicorn app.main:app --reload --port 8000 --host 0.0.0.0
pause
