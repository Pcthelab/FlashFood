FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S flashfood && adduser -S flashfood -G flashfood
COPY --from=build --chown=flashfood:flashfood /workspace/target/flashfood-backend-1.0.0.jar app.jar
USER flashfood
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
