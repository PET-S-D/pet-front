import PropTypes from 'prop-types'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './MapaUnidades.module.css'

/**
 * Mapa da rede de unidades (GEO-B4/B5) com Leaflet + OpenStreetMap.
 *
 * Usa `CircleMarker` (círculos vetoriais) em vez dos marcadores padrão do
 * Leaflet — assim não depende dos arquivos de ícone (que quebram sob bundler)
 * e permite variar o raio por volume de casos (mapa de calor simples).
 *
 * Espera `pontos` no formato:
 *   { id, nome, tipo, latitude, longitude, total?, maps_url? }
 */

const COR_TIPO = {
  APS: '#2563eb',
  CAPS: '#16a34a',
  AMBULATORIO: '#d97706',
}

// Centro padrão (Brasil/Nordeste) quando não há pontos para enquadrar.
const CENTRO_PADRAO = [-9.6498, -35.7089]

function raioPorTotal(total) {
  if (!total) return 8
  return Math.min(8 + Math.sqrt(total) * 4, 28)
}

export default function MapaUnidades({ pontos, altura = 420 }) {
  const validos = pontos.filter(
    (p) => p.latitude != null && p.longitude != null
  )

  if (validos.length === 0) {
    return (
      <div className={styles.vazio} style={{ height: altura }}>
        Nenhuma unidade com coordenadas cadastradas para exibir no mapa.
      </div>
    )
  }

  const centro = [Number(validos[0].latitude), Number(validos[0].longitude)]

  return (
    <div className={styles.wrapper} style={{ height: altura }}>
      <MapContainer
        center={centro}
        zoom={11}
        scrollWheelZoom={false}
        className={styles.mapa}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validos.map((p) => {
          const cor = COR_TIPO[p.tipo] || '#64748b'
          return (
            <CircleMarker
              key={p.id ?? `${p.latitude},${p.longitude}`}
              center={[Number(p.latitude), Number(p.longitude)]}
              radius={raioPorTotal(p.total)}
              pathOptions={{ color: cor, fillColor: cor, fillOpacity: 0.5 }}
            >
              <Popup>
                <strong>{p.nome}</strong>
                <br />
                {p.municipio || ''}
                {typeof p.total === 'number' && (
                  <>
                    <br />
                    {p.total} caso(s)
                  </>
                )}
                {p.maps_url && (
                  <>
                    <br />
                    <a href={p.maps_url} target="_blank" rel="noopener noreferrer">
                      Abrir no Maps →
                    </a>
                  </>
                )}
              </Popup>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}

MapaUnidades.propTypes = {
  pontos: PropTypes.arrayOf(PropTypes.object).isRequired,
  altura: PropTypes.number,
}
