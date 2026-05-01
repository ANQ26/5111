#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <DHT.h>

#define DHTPIN 4
#define DHTTYPE DHT22

#define LIGHT_SENSOR_PIN 34

#define SENSOR_ID "ESP32-001"
#define WIFI_SSID "your_wifi_ssid"
#define WIFI_PASSWORD "your_wifi_password"
#define SERVER_URL "http://localhost:3000/api/sensors/data"

#define READ_INTERVAL 5000

DHT dht(DHTPIN, DHTTYPE);

unsigned long lastReadTime = 0;
float lastTemperature = 0;
float lastHumidity = 0;
int lastLightLevel = 0;
int lastCO2 = 400;
int lastPM25 = 10;

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("=== Urban Microclimate Sensor Node ===");
  Serial.println("Initializing sensors...");

  dht.begin();
  
  Wire.begin(21, 22);
  
  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi connected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWiFi connection failed!");
    Serial.println("Continuing in offline mode...");
  }
  
  Serial.println("System ready.");
  Serial.println("");
}

void loop() {
  unsigned long currentMillis = millis();
  
  if (currentMillis - lastReadTime >= READ_INTERVAL) {
    lastReadTime = currentMillis;
    
    readSensors();
    
    sendDataToServer();
    
    printSensorData();
  }
  
  if (Serial.available() > 0) {
    handleSerialCommand();
  }
}

void readSensors() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  
  if (!isnan(h)) {
    lastHumidity = h;
  }
  if (!isnan(t)) {
    lastTemperature = t;
  }
  
  int lightValue = analogRead(LIGHT_SENSOR_PIN);
  lastLightLevel = map(lightValue, 0, 4095, 0, 10000);
  
  lastCO2 = simulateCO2Sensor();
  lastPM25 = simulatePM25Sensor();
}

int simulateCO2Sensor() {
  static int baseCO2 = 420;
  static int trend = 1;
  
  if (random(100) < 10) {
    trend = -trend;
  }
  
  baseCO2 += trend * random(5, 15);
  baseCO2 = constrain(baseCO2, 380, 1500);
  
  return baseCO2 + random(-10, 10);
}

int simulatePM25Sensor() {
  static int basePM25 = 12;
  
  if (random(100) < 5) {
    basePM25 += random(-5, 6);
  }
  
  basePM25 = constrain(basePM25, 5, 50);
  
  return basePM25 + random(-2, 3);
}

void sendDataToServer() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi not connected, skipping data send");
    return;
  }
  
  HTTPClient http;
  
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  
  String jsonPayload = "{";
  jsonPayload += "\"deviceId\":\"" + String(SENSOR_ID) + "\",";
  jsonPayload += "\"temperature\":" + String(lastTemperature, 2) + ",";
  jsonPayload += "\"humidity\":" + String(lastHumidity, 2) + ",";
  jsonPayload += "\"lightLevel\":" + String(lastLightLevel) + ",";
  jsonPayload += "\"airQuality\":{";
  jsonPayload += "\"pm25\":" + String(lastPM25) + ",";
  jsonPayload += "\"pm10\":" + String(lastPM25 * 1.5) + ",";
  jsonPayload += "\"co2\":" + String(lastCO2) + ",";
  jsonPayload += "\"tvoc\":" + String(random(100, 300));
  jsonPayload += "}";
  jsonPayload += "}";
  
  Serial.println("Sending data:");
  Serial.println(jsonPayload);
  
  int httpResponseCode = http.POST(jsonPayload);
  
  if (httpResponseCode > 0) {
    Serial.print("HTTP Response code: ");
    Serial.println(httpResponseCode);
    
    String response = http.getString();
    Serial.println("Response: " + response);
  } else {
    Serial.print("Error code: ");
    Serial.println(httpResponseCode);
    Serial.println("HTTP POST failed: " + http.errorToString(httpResponseCode));
  }
  
  http.end();
}

void printSensorData() {
  Serial.println("========================================");
  Serial.println("Sensor Readings:");
  Serial.print("Temperature: ");
  Serial.print(lastTemperature, 2);
  Serial.println(" °C");
  
  Serial.print("Humidity:    ");
  Serial.print(lastHumidity, 2);
  Serial.println(" %");
  
  Serial.print("Light Level: ");
  Serial.print(lastLightLevel);
  Serial.println(" lux");
  
  Serial.print("CO2 Level:   ");
  Serial.print(lastCO2);
  Serial.println(" ppm");
  
  Serial.print("PM2.5:       ");
  Serial.print(lastPM25);
  Serial.println(" μg/m³");
  Serial.println("========================================");
  Serial.println("");
}

void handleSerialCommand() {
  String command = Serial.readStringUntil('\n');
  command.trim();
  
  if (command == "read") {
    readSensors();
    printSensorData();
  } 
  else if (command == "send") {
    sendDataToServer();
  }
  else if (command == "status") {
    Serial.println("=== Device Status ===");
    Serial.print("WiFi Status: ");
    Serial.println(WiFi.status() == WL_CONNECTED ? "Connected" : "Disconnected");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("Device ID: ");
    Serial.println(SENSOR_ID);
    Serial.print("Uptime: ");
    Serial.print(millis() / 1000);
    Serial.println(" seconds");
  }
  else if (command == "help") {
    Serial.println("=== Available Commands ===");
    Serial.println("read   - Read sensors immediately");
    Serial.println("send   - Send data to server");
    Serial.println("status - Show device status");
    Serial.println("reset  - Reset device");
    Serial.println("help   - Show this help message");
  }
  else if (command == "reset") {
    ESP.restart();
  }
}
