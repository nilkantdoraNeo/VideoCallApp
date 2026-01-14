import { Injectable } from '@angular/core';
import { Client } from '@stomp/stompjs';
import * as SockJS from 'sockjs-client';

@Injectable({ providedIn: 'root' })
export class SignalingService {

  private client!: Client;

  connect(roomId: string, onMessage: (msg: any) => void) {
    this.client = new Client({
      webSocketFactory: () => new SockJS('http://localhost:8080/ws')
    });

    this.client.onConnect = () => {
      this.client.subscribe(`/topic/room/${roomId}`, msg =>
        onMessage(JSON.parse(msg.body))
      );
    };

    this.client.activate();
  }

  send(roomId: string, message: any) {
    this.client.publish({
      destination: `/app/signal/${roomId}`,
      body: JSON.stringify(message)
    });
  }
}
