import {
  Component, OnInit, AfterViewInit, OnDestroy,
  ViewChild, ElementRef
} from '@angular/core';
import { SignalingService } from '../signaling.service';

type CallState = 'IDLE' | 'CALLING' | 'RINGING' | 'IN_CALL';

@Component({
  selector: 'app-video-call',
  templateUrl: './video-call-component.component.html'
})
export class VideoCallComponentComponent  implements OnInit, AfterViewInit, OnDestroy {

  roomId = 'room1';
  clientId = Math.random().toString(36).substring(2);

  callState: CallState = 'IDLE';
  isCaller = false;
  isVideo = true;
  showControls = true;
  hideControlsTimeout: any;

 @ViewChild('localVideo', { static: false })
localVideo!: ElementRef<HTMLVideoElement>;

@ViewChild('remoteVideo', { static: false })
remoteVideo!: ElementRef<HTMLVideoElement>;

  peer!: RTCPeerConnection;
  localStream!: MediaStream;

  constructor(private signaling: SignalingService) {}

  ngOnInit() {
    this.createPeer();
    this.signaling.connect(this.roomId, msg => this.handleSignal(msg));
  }

  ngAfterViewInit() {
    this.initMedia(true);
    this.startHideControlsTimer();
  }

  /* ---------------- MEDIA ---------------- */

  initMedia(video: boolean) {
    navigator.mediaDevices.getUserMedia({
      video,
      audio: true
    }).then(stream => {
      this.localStream = stream;
      this.localVideo.nativeElement.srcObject = stream;

      stream.getTracks().forEach(t =>
        this.peer.addTrack(t, stream)
      );
    });
  }

  switchToAudio() {
    this.isVideo = false;
    this.hangUp(false);
    this.initMedia(false);
  }

  /* ---------------- PEER ---------------- */

  createPeer() {
    this.peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    this.peer.onicecandidate = e => {
      if (e.candidate) {
        this.signaling.send(this.roomId, {
          type: 'ICE',
          from: this.clientId,
          data: e.candidate
        });
      }
    };

    this.peer.ontrack = e => {
      this.remoteVideo.nativeElement.srcObject = e.streams[0];
    };
  }

  /* ---------------- CALL ACTIONS ---------------- */

  startCall() {
    this.isCaller = true;
    this.callState = 'CALLING';

    this.signaling.send(this.roomId, {
      type: 'CALL_REQUEST',
      from: this.clientId
    });
  }

  acceptCall() {
    this.callState = 'IN_CALL';

    this.signaling.send(this.roomId, {
      type: 'CALL_ACCEPTED',
      from: this.clientId
    });
  }

  rejectCall() {
    this.callState = 'IDLE';

    this.signaling.send(this.roomId, {
      type: 'CALL_REJECTED',
      from: this.clientId
    });
  }

  hangUp(send = true) {
    this.callState = 'IDLE';

    if (send) {
      this.signaling.send(this.roomId, {
        type: 'HANG_UP',
        from: this.clientId
      });
    }

    this.peer.close();
    this.createPeer();
    this.clearHideControlsTimer();
    this.showControls = true;
  }

  /* ---------------- SIGNAL HANDLER ---------------- */

  handleSignal(msg: any) {

    if (msg.from === this.clientId) return;

    switch (msg.type) {

      case 'CALL_REQUEST':
        this.callState = 'RINGING';
        break;

      case 'CALL_ACCEPTED':
        this.createOffer();
        break;

      case 'CALL_REJECTED':
        this.callState = 'IDLE';
        break;

      case 'OFFER':
        this.peer.setRemoteDescription(msg.data)
          .then(() => this.peer.createAnswer())
          .then(answer => {
            this.peer.setLocalDescription(answer);
            this.signaling.send(this.roomId, {
              type: 'ANSWER',
              from: this.clientId,
              data: answer
            });
          });
        break;

      case 'ANSWER':
        if (this.peer.signalingState === 'have-local-offer') {
          this.peer.setRemoteDescription(msg.data);
          this.callState = 'IN_CALL';
        }
        break;

      case 'ICE':
        this.peer.addIceCandidate(msg.data);
        break;

      case 'HANG_UP':
        this.hangUp(false);
        break;
    }
  }

  createOffer() {
    this.peer.createOffer()
      .then(o => {
        this.peer.setLocalDescription(o);
        this.signaling.send(this.roomId, {
          type: 'OFFER',
          from: this.clientId,
          data: o
        });
      });
  }

  /* ---------------- CONTROLS VISIBILITY ---------------- */

  onScreenTouch() {
    this.showControls = true;
    this.startHideControlsTimer();
  }

  startHideControlsTimer() {
    this.clearHideControlsTimer();
    
    if (this.callState === 'IN_CALL') {
      this.hideControlsTimeout = setTimeout(() => {
        this.showControls = false;
      }, 5000);
    }
  }

  clearHideControlsTimer() {
    if (this.hideControlsTimeout) {
      clearTimeout(this.hideControlsTimeout);
      this.hideControlsTimeout = null;
    }
  }

  ngOnDestroy() {
    this.clearHideControlsTimer();
  }
}
