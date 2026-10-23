import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

interface Props { lat?: number | null; lng?: number | null; radiusM?: number | null; onPick?: (lat: number, lng: number) => void; height?: number }

const DEFAULT_CENTER: [number, number] = [16.0544, 108.2022]; // Việt Nam, khi chưa có tọa độ

/** Bản đồ nhỏ vẽ tâm và vòng bán kính geofence; bấm lên bản đồ để chọn tọa độ. Dùng ô nền OpenStreetMap. */
export function GeofenceMap({ lat, lng, radiusM, onPick, height = 220 }: Props) {
	const host = useRef<HTMLDivElement>(null);
	const map = useRef<L.Map | null>(null);
	const layer = useRef<L.LayerGroup | null>(null);
	const pick = useRef(onPick);
	useEffect(() => { pick.current = onPick; });

	useEffect(() => {
		if (!host.current) return;
		const m = L.map(host.current, { zoomControl: true, attributionControl: true }).setView(DEFAULT_CENTER, 5);
		L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
		layer.current = L.layerGroup().addTo(m);
		m.on('click', e => pick.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))));
		map.current = m;
		return () => { m.remove(); map.current = null; layer.current = null; };
	}, []);

	useEffect(() => {
		const m = map.current, g = layer.current;
		if (!m || !g) return;
		g.clearLayers();
		if (lat == null || lng == null) return;
		const center: [number, number] = [lat, lng];
		L.circleMarker(center, { radius: 6, color: '#059669', fillColor: '#059669', fillOpacity: 1 }).addTo(g);
		if (radiusM && radiusM > 0) {
			const circle = L.circle(center, { radius: radiusM, color: '#059669', fillColor: '#059669', fillOpacity: 0.15, weight: 1.5 }).addTo(g);
			m.fitBounds(circle.getBounds(), { maxZoom: 18, padding: [24, 24] });
		} else m.setView(center, 16);
	}, [lat, lng, radiusM]);

	return <div ref={host} role="img" aria-label="Bản đồ vùng chấm công" style={{ height, borderRadius: 6, border: '1px solid #e5e7eb', zIndex: 0 }} />;
}
