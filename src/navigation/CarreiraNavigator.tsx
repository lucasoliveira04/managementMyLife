import React, { useState } from 'react';
import { View } from 'react-native';
import BarraAbas, { type ItemAba } from './BarraAbas';
import PerfilScreen from '../screens/PerfilScreen';
import ExperienciasScreen from '../screens/ExperienciasScreen';
import FormacaoScreen from '../screens/FormacaoScreen';
import CurriculoScreen from '../screens/CurriculoScreen';

type RotaCarreira = 'perfil' | 'experiencias' | 'formacao' | 'curriculo';

const ITENS: ItemAba<RotaCarreira>[] = [
  { rota: 'perfil', rotulo: 'Perfil', icone: 'person-outline', iconeAtivo: 'person' },
  { rota: 'experiencias', rotulo: 'Experiências', icone: 'briefcase-outline', iconeAtivo: 'briefcase' },
  { rota: 'formacao', rotulo: 'Formação', icone: 'school-outline', iconeAtivo: 'school' },
  { rota: 'curriculo', rotulo: 'Currículo', icone: 'document-text-outline', iconeAtivo: 'document-text' },
];

// Área Carreira: perfil (currículo/LinkedIn), experiências, formação e o currículo montado.
export default function CarreiraNavigator() {
  const [rota, setRota] = useState<RotaCarreira>('perfil');
  return (
    <>
      <View style={{ flex: 1 }}>
        {rota === 'perfil' && <PerfilScreen />}
        {rota === 'experiencias' && <ExperienciasScreen />}
        {rota === 'formacao' && <FormacaoScreen />}
        {rota === 'curriculo' && <CurriculoScreen />}
      </View>
      <BarraAbas itens={ITENS} ativa={rota} onMudar={setRota} />
    </>
  );
}
