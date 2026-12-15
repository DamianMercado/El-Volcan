package com.elvolcan.ms_auth.service;

import com.elvolcan.ms_auth.client.UsuarioClient;
import com.elvolcan.ms_auth.dto.request.LoginRequest;
import com.elvolcan.ms_auth.dto.response.AuthResponse;
import com.elvolcan.ms_auth.dto.response.UsuarioExternoResponse;
import com.elvolcan.ms_auth.dto.response.ValidacionAuthResponse;
import com.elvolcan.ms_auth.enums.EstadoSesion;
import com.elvolcan.ms_auth.mapper.AuthMapper;
import com.elvolcan.ms_auth.model.SesionAuth;
import com.elvolcan.ms_auth.repository.SesionAuthRepository;
import com.elvolcan.ms_auth.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private SesionAuthRepository sesionAuthRepository;

    @Mock
    private AuthMapper authMapper;

    @Mock
    private UsuarioClient usuarioClient;

    @InjectMocks
    private AuthService authService;

    @Test
    void validarToken_debeValidarJwtRealCriptograficamente() {
        JwtUtil jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "ElVolcanSecretKeyParaAutenticacionMicroserviciosJWT2026Segura123456");
        ReflectionTestUtils.setField(jwtUtil, "expirationMs", 86400000L);
        ReflectionTestUtils.setField(authService, "jwtUtil", jwtUtil);

        String jwt = jwtUtil.generarToken(1L, "Andrea Muñoz", "admin@el-volcan.com", "ADMIN");

        SesionAuth sesion = SesionAuth.builder()
                .id(1L)
                .idUsuario(1L)
                .nombreUsuario("Andrea Muñoz")
                .email("admin@el-volcan.com")
                .rol("ADMIN")
                .token(jwt)
                .fechaInicio(LocalDateTime.now().minusMinutes(5))
                .fechaExpiracion(LocalDateTime.now().plusHours(10))
                .estado(EstadoSesion.ACTIVA)
                .build();

        when(sesionAuthRepository.findByToken(jwt)).thenReturn(Optional.of(sesion));

        ValidacionAuthResponse res = authService.validarToken("Bearer " + jwt);
        assertTrue(res.isValido());
        assertEquals("ADMIN", res.getRol());
        assertEquals("admin@el-volcan.com", res.getEmail());
    }

    @Test
    void login_incluyeDatosDeDespachoYPerfilEnAuthResponse() {
        JwtUtil jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "ElVolcanSecretKeyParaAutenticacionMicroserviciosJWT2026Segura123456");
        ReflectionTestUtils.setField(jwtUtil, "expirationMs", 86400000L);
        ReflectionTestUtils.setField(authService, "jwtUtil", jwtUtil);

        LoginRequest req = new LoginRequest();
        req.setEmail("cliente@el-volcan.com");
        req.setPassword("cliente123");

        UsuarioExternoResponse usuario = UsuarioExternoResponse.builder()
                .id(4L)
                .nombre("Damian")
                .apellido("Mercado")
                .email("cliente@el-volcan.com")
                .rut("12.345.678-5")
                .telefono("+56 9 8765 4321")
                .direccion("Av. Concha y Toro 1420")
                .comuna("Puente Alto")
                .rol("CLIENTE")
                .build();

        when(usuarioClient.validarCredenciales(req)).thenReturn(usuario);
        when(sesionAuthRepository.save(any(SesionAuth.class))).thenAnswer(inv -> inv.getArgument(0));
        when(authMapper.toResponse(any(SesionAuth.class))).thenAnswer(inv -> {
            SesionAuth s = inv.getArgument(0);
            return AuthResponse.builder()
                    .idUsuario(s.getIdUsuario())
                    .nombreUsuario(s.getNombreUsuario())
                    .email(s.getEmail())
                    .rol(s.getRol())
                    .token(s.getToken())
                    .build();
        });

        AuthResponse res = authService.login(req);
        assertEquals("Damian", res.getNombre());
        assertEquals("Mercado", res.getApellido());
        assertEquals("+56 9 8765 4321", res.getTelefono());
        assertEquals("Av. Concha y Toro 1420", res.getDireccion());
        assertEquals("Puente Alto", res.getComuna());
        assertEquals("12.345.678-5", res.getRut());
    }
}
