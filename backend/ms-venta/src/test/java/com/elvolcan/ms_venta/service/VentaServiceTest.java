package com.elvolcan.ms_venta.service;

import com.elvolcan.ms_venta.client.*;
import com.elvolcan.ms_venta.dto.request.ItemVentaRequest;
import com.elvolcan.ms_venta.dto.request.VentaRequest;
import com.elvolcan.ms_venta.dto.response.ProductoCatalogoExternoResponse;
import com.elvolcan.ms_venta.dto.response.VentaResponse;
import com.elvolcan.ms_venta.enums.EstadoVenta;
import com.elvolcan.ms_venta.exception.AccesoPedidoRestringidoException;
import com.elvolcan.ms_venta.exception.VentaNoEncontradaException;
import com.elvolcan.ms_venta.mapper.VentaMapper;
import com.elvolcan.ms_venta.model.Venta;
import com.elvolcan.ms_venta.repository.VentaRepository;
import com.elvolcan.ms_venta.security.JwtAuthValidator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VentaServiceTest {

    @Mock
    private VentaRepository ventaRepository;

    @Mock
    private VentaMapper ventaMapper;

    @Mock
    private JwtAuthValidator jwtAuthValidator;

    @Mock
    private RutaDespachoService rutaDespachoService;

    @Mock
    private AuthClient authClient;

    @Mock
    private UsuarioClient usuarioClient;

    @Mock
    private CatalogoClient catalogoClient;

    @Mock
    private InventarioClient inventarioClient;

    @Mock
    private PagoClient pagoClient;

    @InjectMocks
    private VentaService ventaService;

    @Test
    void obtenerPorId_debeRetornarVenta() {
        Venta v = Venta.builder().id(1L).codigoVenta("EV-101").estadoVenta(EstadoVenta.EN_RUTA).build();
        VentaResponse r = VentaResponse.builder().id(1L).codigoVenta("EV-101").estadoVenta(EstadoVenta.EN_RUTA).build();

        when(ventaRepository.findById(1L)).thenReturn(Optional.of(v));
        when(ventaMapper.toResponse(v)).thenReturn(r);

        VentaResponse res = ventaService.obtenerPorId(1L);
        assertEquals("EV-101", res.getCodigoVenta());
    }

    @Test
    void obtenerPorUsuarioPaginado_debeRetornarPaginaDeVentas() {
        Venta v1 = Venta.builder().id(10L).codigoVenta("EV-110").idUsuario(4L).estadoVenta(EstadoVenta.EN_RUTA).build();
        VentaResponse r1 = VentaResponse.builder().id(10L).codigoVenta("EV-110").idUsuario(4L).estadoVenta(EstadoVenta.EN_RUTA).build();
        Page<Venta> pagina = new PageImpl<>(List.of(v1));

        when(ventaRepository.findByIdUsuario(eq(4L), any(Pageable.class))).thenReturn(pagina);
        when(ventaMapper.toResponse(v1)).thenReturn(r1);

        Page<VentaResponse> res = ventaService.obtenerPorUsuarioPaginado(4L, null, 0, 5);
        assertEquals(1, res.getTotalElements());
        assertEquals("EV-110", res.getContent().get(0).getCodigoVenta());
    }

    @Test
    void obtenerMisPedidos_soloRetornaPedidosDelUsuarioAutenticado() {
        Venta propia = Venta.builder().id(10L).codigoVenta("EV-110").idUsuario(4L).email("cliente@el-volcan.com").estadoVenta(EstadoVenta.EN_RUTA).build();
        Venta ajena = Venta.builder().id(1L).codigoVenta("EV-101").idUsuario(4L).email("maria.gomez@gmail.com").estadoVenta(EstadoVenta.EN_RUTA).build();
        VentaResponse rPropia = VentaResponse.builder().id(10L).codigoVenta("EV-110").idUsuario(4L).email("cliente@el-volcan.com").build();

        when(jwtAuthValidator.extraerUsuarioDesdeToken("Bearer token-valido"))
                .thenReturn(Map.of("idUsuario", 4L, "email", "cliente@el-volcan.com", "rol", "CLIENTE"));
        when(ventaRepository.findByIdUsuario(4L)).thenReturn(List.of(propia, ajena));
        when(ventaRepository.findByEmailIgnoreCase("cliente@el-volcan.com")).thenReturn(List.of(propia));
        when(ventaMapper.toResponseList(List.of(propia))).thenReturn(List.of(rPropia));

        List<VentaResponse> res = ventaService.obtenerMisPedidos("Bearer token-valido");
        assertEquals(1, res.size());
        assertEquals("EV-110", res.get(0).getCodigoVenta());
    }

    @Test
    void obtenerSeguimientoPorCodigo_normalizaCodigoYOcultaDatosSensibles() {
        Venta v = Venta.builder()
                .id(20L)
                .codigoVenta("EV-120")
                .cliente("Invitado Gas")
                .rut("12345678-5")
                .email("invitado@correo.cl")
                .telefono("+56 9 8765 4321")
                .estadoVenta(EstadoVenta.EN_RUTA)
                .build();
        VentaResponse r = VentaResponse.builder()
                .id(20L)
                .codigoVenta("EV-120")
                .cliente("Invitado Gas")
                .rut("12345678-5")
                .email("invitado@correo.cl")
                .telefono("+56 9 8765 4321")
                .estadoVenta(EstadoVenta.EN_RUTA)
                .build();

        when(ventaRepository.findByCodigoVentaIgnoreCase("EV-120")).thenReturn(Optional.of(v));
        when(ventaMapper.toResponse(v)).thenReturn(r);

        VentaResponse res = ventaService.obtenerSeguimientoPorCodigo(" #ev-120 ");
        assertEquals("EV-120", res.getCodigoVenta());
        assertEquals(EstadoVenta.EN_RUTA, res.getEstadoVenta());
        assertNull(res.getRut());
        assertNull(res.getEmail());
        assertNull(res.getTelefono());
    }

    @Test
    void obtenerSeguimientoPorCodigo_lanzaExcepcionSiNoExiste() {
        when(ventaRepository.findByCodigoVentaIgnoreCase("EV-999")).thenReturn(Optional.empty());
        assertThrows(VentaNoEncontradaException.class,
                () -> ventaService.obtenerSeguimientoPorCodigo("EV-999"));
    }

    @Test
    void obtenerSeguimientoPorCodigo_noCalculaRutaSiNoHayRepartidorAsignado() {
        Venta sinRepartidor = Venta.builder()
                .id(30L)
                .codigoVenta("EV-130")
                .direccion("Av. Concha y Toro 1420")
                .comuna("Puente Alto")
                .repartidor(null)
                .estadoVenta(EstadoVenta.PENDIENTE)
                .build();
        VentaResponse r = VentaResponse.builder()
                .id(30L)
                .codigoVenta("EV-130")
                .estadoVenta(EstadoVenta.PENDIENTE)
                .build();

        when(ventaRepository.findByCodigoVentaIgnoreCase("EV-130")).thenReturn(Optional.of(sinRepartidor));
        when(ventaMapper.toResponse(sinRepartidor)).thenReturn(r);

        ventaService.obtenerSeguimientoPorCodigo("EV-130");

        verify(rutaDespachoService, never()).calcularDatosEntrega(any(), any(), anyBoolean());
    }

    @Test
    void obtenerSeguimientoPorCodigo_bloqueaPedidosCreadosConCuenta() {
        Venta conCuenta = Venta.builder()
                .id(40L)
                .codigoVenta("EV-140")
                .idUsuario(4L)
                .cliente("Cliente Registrado")
                .estadoVenta(EstadoVenta.EN_RUTA)
                .build();

        when(ventaRepository.findByCodigoVentaIgnoreCase("EV-140")).thenReturn(Optional.of(conCuenta));

        assertThrows(AccesoPedidoRestringidoException.class,
                () -> ventaService.obtenerSeguimientoPorCodigo("EV-140"));
    }

    @Test
    void generarCodigoVenta_diferenciaEVRParaRegistradoYEVNRParaInvitado() {
        when(ventaRepository.findByCodigoVentaStartingWithIgnoreCase("EVR-"))
                .thenReturn(List.of(
                        Venta.builder().codigoVenta("EVR-001").build(),
                        Venta.builder().codigoVenta("EVR-009").build()
                ));
        when(ventaRepository.existsByCodigoVentaIgnoreCase("EVR-010")).thenReturn(false);

        when(ventaRepository.findByCodigoVentaStartingWithIgnoreCase("EVNR-"))
                .thenReturn(List.of());
        when(ventaRepository.existsByCodigoVentaIgnoreCase("EVNR-001")).thenReturn(false);

        assertEquals("EVR-010", ventaService.generarCodigoVenta(4L));
        assertEquals("EVNR-001", ventaService.generarCodigoVenta(null));
    }

    @Test
    void crearVenta_asignaCodigoEVRConSesionYEVNRSinSesion() {
        ProductoCatalogoExternoResponse producto = new ProductoCatalogoExternoResponse();
        producto.setCodigo("CL002");
        producto.setNombre("Cilindro gas licuado 11 kg");
        producto.setPrecio(23990.0);
        producto.setStock(20);

        ItemVentaRequest item = new ItemVentaRequest();
        item.setCodigoProducto("CL002");
        item.setCantidad(1);

        VentaRequest reqRegistrado = new VentaRequest();
        reqRegistrado.setIdUsuario(4L);
        reqRegistrado.setCliente("Cliente Registrado");
        reqRegistrado.setDireccion("Av. Central 120");
        reqRegistrado.setComuna("Puente Alto");
        reqRegistrado.setMetodoPago("repartidor");
        reqRegistrado.setItems(List.of(item));

        VentaRequest reqInvitado = new VentaRequest();
        reqInvitado.setIdUsuario(null);
        reqInvitado.setCliente("Cliente Invitado");
        reqInvitado.setDireccion("Av. Central 125");
        reqInvitado.setComuna("Puente Alto");
        reqInvitado.setMetodoPago("repartidor");
        reqInvitado.setItems(List.of(item));

        when(catalogoClient.obtenerProductoPorCodigo("CL002")).thenReturn(producto);
        when(ventaRepository.findByCodigoVentaStartingWithIgnoreCase("EVR-")).thenReturn(List.of());
        when(ventaRepository.findByCodigoVentaStartingWithIgnoreCase("EVNR-")).thenReturn(List.of());
        when(ventaRepository.existsByCodigoVentaIgnoreCase(any())).thenReturn(false);
        when(ventaRepository.save(any(Venta.class))).thenAnswer(inv -> inv.getArgument(0));
        when(ventaMapper.toResponse(any(Venta.class))).thenAnswer(inv -> {
            Venta v = inv.getArgument(0);
            return VentaResponse.builder()
                    .codigoVenta(v.getCodigoVenta())
                    .idUsuario(v.getIdUsuario())
                    .build();
        });

        VentaResponse resRegistrado = ventaService.crearVenta(reqRegistrado);
        VentaResponse resInvitado = ventaService.crearVenta(reqInvitado);

        assertEquals("EVR-001", resRegistrado.getCodigoVenta());
        assertEquals(4L, resRegistrado.getIdUsuario());
        assertEquals("EVNR-001", resInvitado.getCodigoVenta());
        assertNull(resInvitado.getIdUsuario());
    }

    @Test
    void obtenerSeguimientoPorCodigo_enriquecePatenteYTelefonoDelRepartidor() {
        Venta sinPatente = Venta.builder()
                .id(55L)
                .codigoVenta("EVNR-001")
                .cliente("Damian Mercado")
                .direccion("Av. Central 120")
                .comuna("Puente Alto")
                .repartidor("Carlos Ruiz")
                .estadoVenta(EstadoVenta.EN_RUTA)
                .entrega(new java.util.LinkedHashMap<>(Map.of(
                        "planta", "Puente Alto",
                        "fuente_calculo", "OSRM"
                )))
                .build();

        when(ventaRepository.findByCodigoVentaIgnoreCase("EVNR-001"))
                .thenReturn(Optional.of(sinPatente));
        when(usuarioClient.obtenerRepartidores()).thenReturn(List.of(
                Map.of(
                        "id", 3L,
                        "nombre", "Carlos",
                        "apellido", "Ruiz",
                        "patenteCamion", "KJ-WP-42",
                        "telefono", "+56 9 3333 3333"
                )
        ));
        when(ventaMapper.toResponse(sinPatente)).thenAnswer(inv -> {
            Venta v = inv.getArgument(0);
            return VentaResponse.builder()
                    .codigoVenta(v.getCodigoVenta())
                    .repartidor(v.getRepartidor())
                    .entrega(v.getEntrega())
                    .build();
        });

        VentaResponse res = ventaService.obtenerSeguimientoPorCodigo("EVNR-001");
        assertEquals("KJ-WP-42", res.getEntrega().get("patente_camion"));
        assertEquals("+56 9 3333 3333", res.getEntrega().get("telefono_repartidor"));
        verify(ventaRepository).save(sinPatente);
    }
}
