package com.webRtc.communication.controller;

import com.webRtc.communication.signalMessage.SignalMessageModel;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class SignalController {

    private final SimpMessagingTemplate messagingTemplate;

    public SignalController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/signal/{roomId}")
    public void signal(@DestinationVariable String roomId,
                       SignalMessageModel message) {

        messagingTemplate.convertAndSend(
                "/topic/room/" + roomId,
                message
        );
    }
}
