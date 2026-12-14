// CSC418 Assignment 3 - Jenkins pipeline for Student Notes
// Push to GitHub -> webhook -> deploy app with Docker -> run Selenium tests in Docker -> email the pusher
pipeline {
    agent any

    triggers {
        githubPush()   // started by the GitHub webhook
    }

    environment {
        // CHANGE THIS to your own test repo link
        TEST_REPO   = 'https://github.com/YOUR_GITHUB_USERNAME/notes-app-tests.git'
        APP_URL     = 'http://localhost:3000'
        TEST_IMAGE  = 'markhobson/maven-chrome:latest'
    }

    stages {
        stage('Checkout App Code') {
            steps {
                checkout scm
            }
        }

        stage('Read Committer Email') {
            steps {
                script {
                    // Email of the person who made the push, taken from the commit (NOT hard-coded)
                    env.COMMITTER_EMAIL = sh(script: "git log -1 --pretty=format:'%ae'", returnStdout: true).trim()
                    env.COMMITTER_NAME  = sh(script: "git log -1 --pretty=format:'%an'", returnStdout: true).trim()
                    env.COMMIT_MSG      = sh(script: "git log -1 --pretty=format:'%s'", returnStdout: true).trim()
                    echo "Commit by ${env.COMMITTER_NAME} <${env.COMMITTER_EMAIL}>: ${env.COMMIT_MSG}"
                }
            }
        }

        stage('Deploy (Docker Compose)') {
            steps {
                sh 'docker compose -p notes-app up -d --build'
            }
        }

        stage('Wait for App') {
            steps {
                sh '''
                    for i in $(seq 1 40); do
                        if curl -sf "$APP_URL/health"; then
                            echo ""
                            echo "App is up"
                            exit 0
                        fi
                        echo "Waiting for app... ($i)"
                        sleep 3
                    done
                    docker compose -p notes-app logs app
                    exit 1
                '''
            }
        }

        stage('Checkout Test Code') {
            steps {
                dir('tests') {
                    git branch: 'main', url: "${env.TEST_REPO}"
                }
            }
        }

        stage('Test (Selenium in Docker)') {
            steps {
                sh '''
                    HOST_IDS="$(id -u):$(id -g)"
                    docker run --rm --user root --network host \
                        -e HOST_IDS="$HOST_IDS" \
                        -v "$WORKSPACE/tests":/tests -w /tests \
                        -v maven-repo:/root/.m2 \
                        "$TEST_IMAGE" \
                        sh -c 'mvn -B test -DbaseUrl=http://localhost:3000; rc=$?; chown -R "$HOST_IDS" /tests/target; exit $rc'
                '''
            }
            post {
                always {
                    script {
                        def r = junit(allowEmptyResults: true, testResults: 'tests/target/surefire-reports/*.xml')
                        env.TESTS_TOTAL  = "${r.totalCount}"
                        env.TESTS_PASSED = "${r.passCount}"
                        env.TESTS_FAILED = "${r.failCount}"
                        env.TESTS_SKIPPED = "${r.skipCount}"
                    }
                }
            }
        }
    }

    post {
        always {
            script {
                if (env.COMMITTER_EMAIL) {
                    emailext(
                        to: "${env.COMMITTER_EMAIL}",
                        subject: "Notes App - Build #${env.BUILD_NUMBER}: ${currentBuild.currentResult}",
                        mimeType: 'text/html',
                        attachmentsPattern: 'tests/target/surefire-reports/*.txt',
                        body: """
                            <h2>Selenium Test Results</h2>
                            <p>Hi ${env.COMMITTER_NAME}, your push started this Jenkins build.</p>
                            <p><b>Commit:</b> ${env.COMMIT_MSG}</p>
                            <p><b>Build result:</b> ${currentBuild.currentResult}</p>
                            <table border="1" cellpadding="6" style="border-collapse:collapse">
                              <tr><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped</th></tr>
                              <tr><td>${env.TESTS_TOTAL ?: '0'}</td><td>${env.TESTS_PASSED ?: '0'}</td>
                                  <td>${env.TESTS_FAILED ?: '0'}</td><td>${env.TESTS_SKIPPED ?: '0'}</td></tr>
                            </table>
                            <p>Full details: <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>
                        """
                    )
                } else {
                    echo 'No committer email found, so no email was sent.'
                }
            }
        }
    }
}
