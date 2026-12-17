package com.flashfood.controller;

import com.flashfood.dto.simulation.SimulationSessionResponse;
import com.flashfood.dto.simulation.SimulationSnapshotResponse;
import com.flashfood.dto.simulation.StartSimulationRequest;
import com.flashfood.security.UserPrincipal;
import com.flashfood.service.SimulationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/simulation")
@ConditionalOnProperty(name = "flashfood.simulation.enabled", havingValue = "true")
public class SimulationController {

    private final SimulationService simulationService;

    public SimulationController(SimulationService simulationService) {
        this.simulationService = simulationService;
    }

    @PostMapping("/start")
    public ResponseEntity<SimulationSessionResponse> startSimulation(
            @Valid @RequestBody StartSimulationRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        SimulationSessionResponse response = simulationService.startSimulation(request, principal);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/stop")
    public ResponseEntity<?> stopSimulation(
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        String reason = body != null && body.containsKey("reason") ? body.get("reason") : "Interrompido pelo usuário";
        simulationService.stopSimulation(principal, reason);
        return ResponseEntity.ok(Map.of("message", "Simulação interrompida com sucesso."));
    }

    @PostMapping("/reset")
    public ResponseEntity<?> resetSimulation(@AuthenticationPrincipal UserPrincipal principal) {
        simulationService.resetSimulation(principal);
        return ResponseEntity.ok(Map.of("message", "Simulação reiniciada com sucesso."));
    }

    @PostMapping("/spawn")
    public ResponseEntity<?> spawnCustomer(
            @RequestParam(required = false) String customerName,
            @RequestParam(required = false) String paymentMethod,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        simulationService.spawnCustomer(principal, customerName, paymentMethod);
        return ResponseEntity.ok(Map.of("message", "Cliente gerado na fila de espera."));
    }

    @PostMapping("/tables/{tableNumber}/release")
    public ResponseEntity<?> releaseTable(@PathVariable int tableNumber, @AuthenticationPrincipal UserPrincipal principal) {
        boolean released = simulationService.releaseTable(principal, tableNumber);
        return released ? ResponseEntity.ok(Map.of("message", "Mesa liberada.")) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/speed")
    public ResponseEntity<?> updateSpeed(
            @RequestParam double speed,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        simulationService.updateSpeed(principal, speed);
        return ResponseEntity.ok(Map.of("message", "Velocidade atualizada.", "speedMultiplier", speed));
    }

    @GetMapping("/snapshot")
    public ResponseEntity<SimulationSnapshotResponse> getSnapshot(@AuthenticationPrincipal UserPrincipal principal) {
        SimulationSnapshotResponse snapshot = simulationService.getSnapshot(principal);
        return ResponseEntity.ok(snapshot);
    }

    // IDOR Protected: Retrieves historical simulation runs strictly owned by the authenticated user
    @GetMapping("/history")
    public ResponseEntity<List<SimulationSessionResponse>> getSessionHistory(@AuthenticationPrincipal UserPrincipal principal) {
        List<SimulationSessionResponse> history = simulationService.getSessionHistory(principal);
        return ResponseEntity.ok(history);
    }

    // IDOR Protected: Retrieves a single session verifying ownership
    @GetMapping("/history/{id}")
    public ResponseEntity<SimulationSessionResponse> getSessionById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        SimulationSessionResponse session = simulationService.getSessionById(id, principal);
        return ResponseEntity.ok(session);
    }
}
