pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '15'))
    }

    parameters {
        booleanParam(
            name: 'DEPLOY_TO_DOCKER',
            defaultValue: false,
            description: 'Set to true to deploy the built images via Docker Compose and run live health checks. Kept false by default until approved.'
        )
    }

    environment {
        // Explicit Docker Desktop Linux engine endpoint for Jenkins LocalSystem service
        DOCKER_HOST          = 'npipe:////./pipe/dockerDesktopLinuxEngine'
        COMPOSE_PROJECT_NAME = 'spendwise'

        // Reuse D: drive caches to avoid filling C:
        PIP_CACHE_DIR        = 'D:\\pip-cache'
        npm_config_cache     = 'D:\\npm-cache'
        PYTHONDONTWRITEBYTECODE = '1'
        PYTHONUNBUFFERED     = '1'
        CI                   = 'true'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/main']],
                    userRemoteConfigs: [[url: 'https://github.com/dia-r24/SpendWise.git']]
                ])
                bat '''
                    @echo off
                    git rev-parse --short HEAD
                '''
            }
        }

        stage('Verify Docker Access') {
            steps {
                bat '''
                    @echo off
                    echo Verifying Docker Engine connectivity...
                    docker version --format "Client: {{.Client.Version}} | Server: {{.Server.Version}}"
                    if errorlevel 1 exit /b 1
                    docker compose version
                    if errorlevel 1 exit /b 1
                '''
            }
        }

        stage('Backend Tests (Pytest)') {
            steps {
                dir('backend') {
                    bat '''
                        @echo off
                        if not exist "D:\\pip-cache" mkdir "D:\\pip-cache"
                        if not exist "test-results" mkdir "test-results"
                        if not exist ".venv\\Scripts\\python.exe" (
                            python -m venv .venv
                            if errorlevel 1 exit /b 1
                        )
                        .venv\\Scripts\\python.exe -m pip install --upgrade pip --quiet
                        if errorlevel 1 exit /b 1
                        .venv\\Scripts\\pip.exe install -r requirements.txt --quiet
                        if errorlevel 1 exit /b 1
                        .venv\\Scripts\\pytest.exe -c pytest.ini tests -v --junitxml=test-results/pytest.xml
                        if errorlevel 1 exit /b 1
                    '''
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'backend/test-results/pytest.xml'
                }
            }
        }

        stage('Frontend Tests (Vitest)') {
            steps {
                dir('frontend') {
                    bat '''
                        @echo off
                        if not exist "D:\\npm-cache" mkdir "D:\\npm-cache"
                        call npm ci --no-audit --no-fund
                        if errorlevel 1 exit /b 1
                        call npm test
                        if errorlevel 1 exit /b 1
                    '''
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
                    bat '''
                        @echo off
                        call npm run build
                        if errorlevel 1 exit /b 1
                        if not exist "dist\\index.html" (
                            echo ERROR: Frontend production build output dist\\index.html missing.
                            exit /b 1
                        )
                    '''
                }
            }
        }

        stage('Validate Docker Compose') {
            steps {
                withCredentials([file(credentialsId: 'spendwise-backend-env', variable: 'BACKEND_ENV_FILE')]) {
                    bat '''
                        @echo off
                        copy /Y "%BACKEND_ENV_FILE%" "backend\\.env" >nul
                        if errorlevel 1 exit /b 1
                        docker compose -f docker-compose.yml config --quiet
                        set RC=%ERRORLEVEL%
                        if exist "backend\\.env" del /f /q "backend\\.env" >nul
                        exit /b %RC%
                    '''
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                withCredentials([file(credentialsId: 'spendwise-backend-env', variable: 'BACKEND_ENV_FILE')]) {
                    bat '''
                        @echo off
                        copy /Y "%BACKEND_ENV_FILE%" "backend\\.env" >nul
                        if errorlevel 1 exit /b 1
                        docker compose -f docker-compose.yml build
                        set RC=%ERRORLEVEL%
                        if exist "backend\\.env" del /f /q "backend\\.env" >nul
                        if not "%RC%"=="0" exit /b %RC%
                        docker images --filter "reference=spendwise-*" --format "table {{.Repository}}:{{.Tag}}\\t{{.Size}}"
                    '''
                }
            }
            post {
                always {
                    bat '''
                        @echo off
                        if exist "backend\\.env" del /f /q "backend\\.env" >nul
                    '''
                }
            }
        }

        stage('Deploy (Docker Compose)') {
            when {
                expression { return params.DEPLOY_TO_DOCKER == true }
            }
            steps {
                withCredentials([file(credentialsId: 'spendwise-backend-env', variable: 'BACKEND_ENV_FILE')]) {
                    bat '''
                        @echo off
                        copy /Y "%BACKEND_ENV_FILE%" "backend\\.env" >nul
                        if errorlevel 1 exit /b 1
                        REM Deploy newly built images while preserving persistent volume spendwise_db_data
                        docker compose -f docker-compose.yml up -d --no-build --wait
                        set RC=%ERRORLEVEL%
                        if exist "backend\\.env" del /f /q "backend\\.env" >nul
                        if not "%RC%"=="0" exit /b %RC%
                        docker compose -f docker-compose.yml ps
                    '''
                }
            }
        }

        stage('Post-Deploy Health Checks') {
            when {
                expression { return params.DEPLOY_TO_DOCKER == true }
            }
            steps {
                bat '''
                    @echo off
                    python -c "import urllib.request, sys; urls=['http://127.0.0.1:5002/api/health','http://127.0.0.1:3000/','http://127.0.0.1:3000/nginx-health','http://127.0.0.1:3000/api/health']; failed=[u for u in urls if urllib.request.urlopen(u, timeout=10).status != 200]; print('All health checks passed' if not failed else f'Failed: {failed}'); sys.exit(1 if failed else 0)"
                    if errorlevel 1 exit /b 1
                '''
            }
        }
    }

    post {
        always {
            // Ensure no temporary runtime env file remains in the Jenkins workspace
            bat '''
                @echo off
                if exist "backend\\.env" del /f /q "backend\\.env" >nul
            '''
        }
        success {
            echo 'SpendWise CI/CD pipeline completed successfully.'
        }
        failure {
            echo 'SpendWise CI/CD pipeline failed. Existing Docker volumes and containers were not removed.'
        }
    }
}
