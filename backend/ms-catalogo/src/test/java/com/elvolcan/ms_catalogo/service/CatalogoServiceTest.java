package com.elvolcan.ms_catalogo.service;

import com.elvolcan.ms_catalogo.client.AuthClient;
import com.elvolcan.ms_catalogo.client.InventarioClient;
import com.elvolcan.ms_catalogo.dto.response.InventarioExternoResponse;
import com.elvolcan.ms_catalogo.dto.response.ProductoCatalogoResponse;
import com.elvolcan.ms_catalogo.enums.EstadoProducto;
import com.elvolcan.ms_catalogo.mapper.CatalogoMapper;
import com.elvolcan.ms_catalogo.model.ProductoCatalogo;
import com.elvolcan.ms_catalogo.repository.ProductoCatalogoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CatalogoServiceTest {

    @Mock
    private ProductoCatalogoRepository catalogoRepository;

    @Mock
    private CatalogoMapper catalogoMapper;

    @Mock
    private InventarioClient inventarioClient;

    @Mock
    private AuthClient authClient;

    @InjectMocks
    private CatalogoService catalogoService;

    @Test
    void obtenerPorCodigo_debeEnriquecerConStockDeInventario() {
        ProductoCatalogo prod = ProductoCatalogo.builder()
                .id(1L)
                .codigo("CL002")
                .nombre("Cilindro gas licuado 11 kg")
                .precio(23990.0)
                .imagen("/src/assets/img/productos/CL002.webp")
                .estado(EstadoProducto.ACTIVO)
                .build();
        ProductoCatalogoResponse baseResp = ProductoCatalogoResponse.builder()
                .id(1L)
                .codigo("CL002")
                .nombre("Cilindro gas licuado 11 kg")
                .precio(23990.0)
                .imagen("/src/assets/img/productos/CL002.webp")
                .estado(EstadoProducto.ACTIVO)
                .build();
        InventarioExternoResponse invResp = InventarioExternoResponse.builder()
                .codigoProducto("CL002")
                .stockActual(60)
                .stockMinimo(50)
                .estadoStock("OK")
                .build();

        when(catalogoRepository.findByCodigoIgnoreCase("CL002")).thenReturn(Optional.of(prod));
        when(catalogoMapper.toResponse(prod)).thenReturn(baseResp);
        when(inventarioClient.obtenerStockPorCodigo("CL002")).thenReturn(invResp);

        ProductoCatalogoResponse resultado = catalogoService.obtenerPorCodigo("CL002");
        assertEquals(60, resultado.getStock());
        assertEquals("/api/v1/catalogo/imagenes/CL002.webp", resultado.getImagenEndpoint());
    }

    @Test
    void obtenerTodos_debeConsultarInventarioUnaSolaVezSinNMasUno() {
        ProductoCatalogo p1 = ProductoCatalogo.builder()
                .id(1L).codigo("CL001").nombre("Cilindro 5 kg").precio(12990.0).estado(EstadoProducto.ACTIVO).build();
        ProductoCatalogo p2 = ProductoCatalogo.builder()
                .id(2L).codigo("CL002").nombre("Cilindro 11 kg").precio(23990.0).estado(EstadoProducto.ACTIVO).build();
        ProductoCatalogo p3 = ProductoCatalogo.builder()
                .id(3L).codigo("AC999").nombre("Producto sin stock").precio(1990.0).estado(EstadoProducto.ACTIVO).build();
        ProductoCatalogo eliminado = ProductoCatalogo.builder()
                .id(4L).codigo("EL001").nombre("Eliminado").precio(1000.0).estado(EstadoProducto.ELIMINADO).build();

        ProductoCatalogoResponse r1 = ProductoCatalogoResponse.builder().id(1L).codigo("CL001").nombre("Cilindro 5 kg").build();
        ProductoCatalogoResponse r2 = ProductoCatalogoResponse.builder().id(2L).codigo("CL002").nombre("Cilindro 11 kg").build();
        ProductoCatalogoResponse r3 = ProductoCatalogoResponse.builder().id(3L).codigo("AC999").nombre("Producto sin stock").build();

        InventarioExternoResponse inv1 = InventarioExternoResponse.builder()
                .codigoProducto("cl001").stockActual(80).stockMinimo(10).estadoStock("OK").build();
        InventarioExternoResponse inv2 = InventarioExternoResponse.builder()
                .codigoProducto("CL002").stockActual(200).stockMinimo(20).estadoStock("OK").build();

        when(catalogoRepository.findAll()).thenReturn(List.of(p1, p2, p3, eliminado));
        when(catalogoMapper.toResponse(p1)).thenReturn(r1);
        when(catalogoMapper.toResponse(p2)).thenReturn(r2);
        when(catalogoMapper.toResponse(p3)).thenReturn(r3);
        when(inventarioClient.obtenerTodoInventario()).thenReturn(List.of(inv1, inv2));

        List<ProductoCatalogoResponse> resultado = catalogoService.obtenerTodos();

        assertEquals(3, resultado.size());
        assertEquals(80, resultado.get(0).getStock());
        assertEquals(200, resultado.get(1).getStock());
        assertEquals(0, resultado.get(2).getStock());
        assertEquals("SIN_STOCK", resultado.get(2).getEstadoStock());

        verify(inventarioClient, times(1)).obtenerTodoInventario();
        verify(inventarioClient, never()).obtenerStockPorCodigo(anyString());
        verifyNoInteractions(authClient);
    }

    @Test
    void obtenerTodos_cuandoFallaInventario_degradaSinLanzarExcepcion() {
        ProductoCatalogo p1 = ProductoCatalogo.builder()
                .id(1L).codigo("CL001").nombre("Cilindro 5 kg").precio(12990.0).estado(EstadoProducto.ACTIVO).build();
        ProductoCatalogoResponse r1 = ProductoCatalogoResponse.builder().id(1L).codigo("CL001").build();

        when(catalogoRepository.findAll()).thenReturn(List.of(p1));
        when(catalogoMapper.toResponse(p1)).thenReturn(r1);
        when(inventarioClient.obtenerTodoInventario()).thenThrow(new RuntimeException("Connection refused"));

        List<ProductoCatalogoResponse> resultado = catalogoService.obtenerTodos();

        assertEquals(1, resultado.size());
        assertEquals(0, resultado.get(0).getStock());
        assertEquals("SIN_CONEXION_INVENTARIO", resultado.get(0).getEstadoStock());
        verify(inventarioClient, times(1)).obtenerTodoInventario();
    }
}
