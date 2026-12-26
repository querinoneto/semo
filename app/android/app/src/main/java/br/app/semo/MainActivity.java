package br.app.semo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // O jogo se ajusta sozinho à tela; a letra ampliada do sistema faria o texto sair dela.
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
