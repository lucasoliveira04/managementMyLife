import React, { useState } from 'react';
import { View } from 'react-native';
import BarraAbas, { type ItemAba } from './BarraAbas';
import { ProvedorIdiomaDoc } from './IdiomaDocContext';
import PerfilScreen from '../screens/PerfilScreen';
import ExperienciasScreen from '../screens/ExperienciasScreen';
import FormacaoScreen from '../screens/FormacaoScreen';
import CurriculoScreen from '../screens/CurriculoScreen';
import CartaScreen from '../screens/CartaScreen';

type RotaCarreira = 'perfil' | 'experiencias' | 'formacao' | 'curriculo' | 'carta';

const ITENS: ItemAba<RotaCarreira>[] = [
  { rota: 'perfil', rotulo: 'Perfil', icone: 'person-outline', iconeAtivo: 'person' },
  { rota: 'experiencias', rotulo: 'Experiências', icone: 'briefcase-outline', iconeAtivo: 'briefcase' },
  { rota: 'formacao', rotulo: 'Formação', icone: 'school-outline', iconeAtivo: 'school' },
  { rota: 'curriculo', rotulo: 'Currículo', icone: 'document-text-outline', iconeAtivo: 'document-text' },
  { rota: 'carta', rotulo: 'Carta', icone: 'mail-outline', iconeAtivo: 'mail' },
];

// Área Carreira: perfil, experiências, formação, currículo e carta (os dois últimos em PDF e em 3 idiomas).
export default function CarreiraNavigator() {
  const [rota, setRota] = useState<RotaCarreira>('perfil');
  return (
    <ProvedorIdiomaDoc>
      <View style={{ flex: 1 }}>
        {rota === 'perfil' && <PerfilScreen />}
        {rota === 'experiencias' && <ExperienciasScreen />}
        {rota === 'formacao' && <FormacaoScreen />}
        {rota === 'curriculo' && <CurriculoScreen />}
        {rota === 'carta' && <CartaScreen />}
      </View>
      <BarraAbas itens={ITENS} ativa={rota} onMudar={setRota} />
    </ProvedorIdiomaDoc>
  );
}
