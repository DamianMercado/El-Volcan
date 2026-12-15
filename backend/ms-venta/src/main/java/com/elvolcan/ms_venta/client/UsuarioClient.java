package com.elvolcan.ms_venta.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.Map;

@FeignClient(name = "ms-usuario")
public interface UsuarioClient {

    @GetMapping("/api/v1/usuarios/{id}")
    Object obtenerUsuarioPorId(@PathVariable("id") Long id);

    @GetMapping("/api/v1/usuarios/rol/REPARTIDOR")
    List<Map<String, Object>> obtenerRepartidores();
}
